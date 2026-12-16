<?php

namespace Tests\Feature;

use App\Enums\MoodType;
use App\Enums\TaskPriority;
use App\Models\AiConversation;
use App\Models\AiMessage;
use App\Models\DailyCheckIn;
use App\Models\ScreenTimeEntry;
use App\Models\Task;
use App\Models\User;
use App\Models\UserDataConsent;
use App\Services\PrivacyService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;
use Tests\TestCase;

class AiAssistantTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();

        config([
            'services.ai.api_key' => 'test-api-key',
            'services.ai.base_url' => 'https://api.openai.test/v1',
            'services.ai.model' => 'test-model',
            'services.ai.timeout_seconds' => 1,
            'services.ai.retries' => 0,
        ]);
    }

    private function fakeProvider(string $content = 'Jawaban dari AI.'): void
    {
        Http::fake([
            'api.openai.test/*' => Http::response([
                'choices' => [
                    ['message' => ['role' => 'assistant', 'content' => $content]],
                ],
            ]),
        ]);
    }

    private function configureGemini(
        string $baseUrl = 'https://generativelanguage.googleapis.com/v1beta/openai/',
    ): void {
        config([
            'services.ai.provider' => 'gemini',
            'services.ai.api_key' => 'gemini-test-key',
            'services.ai.base_url' => $baseUrl,
            'services.ai.model' => 'gemini-test-model',
            'services.ai.retries' => 0,
        ]);
    }

    private function fakeGeminiProvider(string $content = 'Jawaban dari Gemini.'): void
    {
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response([
                'choices' => [
                    ['message' => ['role' => 'assistant', 'content' => $content]],
                ],
            ]),
        ]);
    }

    /**
     * @return list<array<string, mixed>>
     */
    private function sentMessages(): array
    {
        $messages = [];

        Http::assertSent(function ($request) use (&$messages): bool {
            $messages = $request->data()['messages'] ?? [];

            return true;
        });

        return $messages;
    }

    private function systemPromptFromLastRequest(): string
    {
        foreach ($this->sentMessages() as $message) {
            if (($message['role'] ?? null) === 'system') {
                return (string) ($message['content'] ?? '');
            }
        }

        return '';
    }

    private function conversationFor(User $user): AiConversation
    {
        return $user->aiConversations()->create([
            'title' => 'Percakapan uji',
        ]);
    }

    public function test_guests_cannot_access_ai_endpoints(): void
    {
        $this->getJson(route('ai.conversations.index'))->assertUnauthorized();
        $this->postJson(route('ai.conversations.store'))->assertUnauthorized();
        $this->patchJson(route('privacy.consents.update', 'mood'), [
            'is_allowed' => true,
        ])->assertUnauthorized();
    }

    public function test_unverified_users_cannot_access_ai_endpoints(): void
    {
        $user = User::factory()->unverified()->create();

        $this->actingAs($user)
            ->getJson(route('ai.conversations.index'))
            ->assertForbidden();
    }

    public function test_conversation_list_is_scoped_to_the_authenticated_user(): void
    {
        $user = User::factory()->create();
        $other = User::factory()->create();

        $own = $this->conversationFor($user);
        $own->messages()->create(['role' => 'user', 'content' => 'Halo']);
        $this->conversationFor($other);

        $response = $this->actingAs($user)->getJson(route('ai.conversations.index'));

        $response->assertOk()
            ->assertJsonCount(1, 'conversations')
            ->assertJsonPath('conversations.0.id', $own->id)
            ->assertJsonPath('conversations.0.messageCount', 1)
            ->assertJsonStructure([
                'consents' => [['category', 'label', 'allowed']],
                'limits' => ['maxMessageLength'],
            ]);
    }

    public function test_user_can_create_and_open_a_conversation(): void
    {
        $user = User::factory()->create();

        $created = $this->actingAs($user)->postJson(
            route('ai.conversations.store'),
            ['title' => 'Fokus hari ini'],
        );

        $created->assertCreated()
            ->assertJsonPath('conversation.title', 'Fokus hari ini');

        $conversationId = $created->json('conversation.id');

        $this->assertDatabaseHas('ai_conversations', [
            'id' => $conversationId,
            'user_id' => $user->id,
        ]);

        $this->actingAs($user)
            ->getJson(route('ai.conversations.show', $conversationId))
            ->assertOk()
            ->assertJsonPath('conversation.id', $conversationId)
            ->assertJsonPath('conversation.messages', []);
    }

    public function test_conversation_title_is_validated(): void
    {
        $user = User::factory()->create();

        $this->actingAs($user)
            ->postJson(route('ai.conversations.store'), [
                'title' => str_repeat('a', 121),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('title');
    }

    public function test_user_cannot_read_or_delete_another_users_conversation(): void
    {
        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $conversation = $this->conversationFor($owner);

        $this->actingAs($intruder)
            ->getJson(route('ai.conversations.show', $conversation))
            ->assertForbidden();

        $this->actingAs($intruder)
            ->deleteJson(route('ai.conversations.destroy', $conversation))
            ->assertForbidden();

        $this->assertDatabaseHas('ai_conversations', ['id' => $conversation->id]);
    }

    public function test_user_cannot_send_a_message_into_another_users_conversation(): void
    {
        $this->fakeProvider();

        $owner = User::factory()->create();
        $intruder = User::factory()->create();
        $conversation = $this->conversationFor($owner);

        $this->actingAs($intruder)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Halo',
            ])
            ->assertForbidden();

        $this->assertSame(0, AiMessage::query()->count());
        Http::assertNothingSent();
    }

    public function test_message_is_validated(): void
    {
        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), ['message' => '   '])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('message');

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => str_repeat('a', 1201),
            ])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('message');
    }

    public function test_message_is_stored_and_a_provider_reply_is_returned(): void
    {
        $this->fakeProvider('Coba tarik napas sebentar.');

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $response = $this->actingAs($user)->postJson(
            route('ai.messages.store', $conversation),
            ['message' => 'Aku sedang lelah.'],
        );

        $response->assertOk()
            ->assertJsonPath('assistantMessage.content', 'Coba tarik napas sebentar.')
            ->assertJsonPath('assistantMessage.role', 'assistant')
            ->assertJsonPath('userMessage.content', 'Aku sedang lelah.')
            ->assertJsonPath('fallback', false);

        $this->assertDatabaseHas('ai_messages', [
            'conversation_id' => $conversation->id,
            'role' => 'user',
            'content' => 'Aku sedang lelah.',
        ]);
        $this->assertDatabaseHas('ai_messages', [
            'conversation_id' => $conversation->id,
            'role' => 'assistant',
            'content' => 'Coba tarik napas sebentar.',
        ]);
    }

    public function test_consent_is_default_deny_and_personal_data_is_not_sent_to_the_provider(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();
        $checkIn = DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Lelah->value,
            'energy_level' => 2,
            'focus_level' => 2,
        ]);
        Task::factory()->for($user)->create([
            'title' => 'Tugas rahasia',
            'status' => 'pending',
            'priority' => TaskPriority::High->value,
        ]);

        $this->assertFalse(
            app(PrivacyService::class)->isAllowed($user, 'mood'),
        );

        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Bagaimana kondisiku hari ini?',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringContainsString('Tidak ada data pribadi yang diizinkan', $system);
        $this->assertStringNotContainsString('Mood hari ini', $system);
        $this->assertStringNotContainsString('Tugas rahasia', $system);
        $this->assertSame(MoodType::Lelah, $checkIn->mood_label);
    }

    public function test_only_consented_categories_are_used_as_context(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Fokus->value,
            'energy_level' => 4,
            'focus_level' => 5,
        ]);
        Task::factory()->for($user)->create([
            'title' => 'Tugas tanpa izin',
            'status' => 'pending',
        ]);

        UserDataConsent::query()->create([
            'user_id' => $user->id,
            'data_category' => 'mood',
            'is_allowed' => true,
            'consented_at' => now(),
            'consent_version' => '2026-12',
        ]);

        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Bagaimana mood-ku?',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringContainsString('Mood hari ini', $system);
        $this->assertStringContainsString('Fokus', $system);
        $this->assertStringNotContainsString('Tugas tanpa izin', $system);
        $this->assertStringNotContainsString('Tugas:', $system);
    }

    public function test_consented_mood_data_adds_a_calculated_trend_line(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Tenang->value,
            'energy_level' => 4,
            'focus_level' => 3,
        ]);

        UserDataConsent::query()->create([
            'user_id' => $user->id,
            'data_category' => 'mood',
            'is_allowed' => true,
            'consented_at' => now(),
            'consent_version' => '2026-12',
        ]);

        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Bagaimana tren mood-ku?',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringContainsString('Tren mood 7 hari', $system);
        $this->assertStringContainsString('rata-rata energi 4', $system);
    }

    public function test_unconsented_analytics_are_not_sent_to_the_provider(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 420,
        ]);

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Lelah->value,
            'energy_level' => 2,
            'focus_level' => 2,
        ]);

        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Bagaimana screen time-ku?',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringNotContainsString('Tren screen time', $system);
        $this->assertStringNotContainsString('Tren mood', $system);
        $this->assertStringContainsString('Tidak ada data pribadi yang diizinkan', $system);
    }

    public function test_consented_screen_time_data_adds_a_trend_line(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();

        ScreenTimeEntry::factory()->for($user)->create([
            'recorded_date' => today()->toDateString(),
            'total_duration_minutes' => 240,
        ]);

        UserDataConsent::query()->create([
            'user_id' => $user->id,
            'data_category' => 'screen_time',
            'is_allowed' => true,
            'consented_at' => now(),
            'consent_version' => '2026-12',
        ]);

        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Bagaimana screen time-ku?',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringContainsString('Tren screen time 7 hari', $system);
        $this->assertStringContainsString('240 menit', $system);
    }

    public function test_system_prompt_separates_facts_from_interpretation_and_disclaims_diagnosis(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Halo',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringContainsString('fakta terhitung', $system);
        $this->assertStringContainsString('interpretasi', $system);
        $this->assertStringContainsString('bukan diagnosis', $system);
    }

    public function test_provider_failure_returns_a_safe_fallback_reply(): void
    {
        Http::fake([
            'api.openai.test/*' => Http::response('Server error', 500),
        ]);

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $response = $this->actingAs($user)->postJson(
            route('ai.messages.store', $conversation),
            ['message' => 'Halo AI'],
        );

        $response->assertOk()
            ->assertJsonPath('fallback', true);

        $this->assertNotEmpty($response->json('assistantMessage.content'));
        $this->assertDatabaseHas('ai_messages', [
            'conversation_id' => $conversation->id,
            'role' => 'assistant',
        ]);
    }

    public function test_gemini_uses_openai_compatible_endpoint_with_bearer_auth_model_and_response(): void
    {
        $this->configureGemini();
        $this->fakeGeminiProvider('Jawaban Gemini.');

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $response = $this->actingAs($user)->postJson(
            route('ai.messages.store', $conversation),
            ['message' => 'Halo Gemini'],
        );

        $response->assertOk()
            ->assertJsonPath('assistantMessage.content', 'Jawaban Gemini.')
            ->assertJsonPath('fallback', false);

        Http::assertSent(function ($request): bool {
            $data = $request->data();

            return $request->url() === 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions'
                && $request->hasHeader('Authorization', 'Bearer gemini-test-key')
                && ($data['model'] ?? null) === 'gemini-test-model'
                && ($data['messages'][0]['role'] ?? null) === 'system'
                && ($data['messages'][1]['role'] ?? null) === 'user'
                && ($data['messages'][1]['content'] ?? null) === 'Halo Gemini';
        });

        $assistant = AiMessage::query()
            ->where('role', 'assistant')
            ->latest('id')
            ->firstOrFail();

        $this->assertSame('gemini', $assistant->metadata['provider'] ?? null);
        $this->assertFalse((bool) ($assistant->metadata['fallback'] ?? true));
    }

    public function test_gemini_full_chat_completions_url_is_not_duplicated(): void
    {
        $this->configureGemini(
            'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions',
        );
        $this->fakeGeminiProvider();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), ['message' => 'Halo'])
            ->assertOk();

        Http::assertSentCount(1);
        Http::assertSent(fn ($request): bool => $request->url()
            === 'https://generativelanguage.googleapis.com/v1beta/openai/chat/completions');
        Http::assertNotSent(fn ($request): bool => str_contains(
            $request->url(),
            '/chat/completions/chat/completions',
        ));
    }

    public function test_gemini_provider_error_returns_a_safe_fallback(): void
    {
        $this->configureGemini();
        Http::fake([
            'generativelanguage.googleapis.com/*' => Http::response('Quota exceeded', 429),
        ]);

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $response = $this->actingAs($user)->postJson(
            route('ai.messages.store', $conversation),
            ['message' => 'Halo Gemini'],
        );

        $response->assertOk()
            ->assertJsonPath('fallback', true);

        $this->assertNotEmpty($response->json('assistantMessage.content'));
        $this->assertStringNotContainsString(
            'Quota exceeded',
            (string) $response->json('assistantMessage.content'),
        );

        $assistant = AiMessage::query()
            ->where('role', 'assistant')
            ->latest('id')
            ->firstOrFail();

        $this->assertSame('fallback', $assistant->metadata['provider'] ?? null);
        $this->assertTrue((bool) ($assistant->metadata['fallback'] ?? false));
    }

    public function test_gemini_connection_timeout_returns_a_safe_fallback(): void
    {
        $this->configureGemini();
        Http::fake([
            'generativelanguage.googleapis.com/*' => fn () => throw new ConnectionException(
                'Connection timed out',
            ),
        ]);

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), ['message' => 'Halo Gemini'])
            ->assertOk()
            ->assertJsonPath('fallback', true);

        $this->assertDatabaseHas('ai_messages', [
            'conversation_id' => $conversation->id,
            'role' => 'assistant',
        ]);
    }

    public function test_gemini_context_remains_consent_gated(): void
    {
        $this->configureGemini();
        $this->fakeGeminiProvider();

        $user = User::factory()->create();

        DailyCheckIn::factory()->for($user)->create([
            'check_in_date' => today()->toDateString(),
            'mood_label' => MoodType::Lelah->value,
            'energy_level' => 2,
            'focus_level' => 2,
        ]);
        Task::factory()->for($user)->create([
            'title' => 'Tugas rahasia Gemini',
            'status' => 'pending',
            'priority' => TaskPriority::High->value,
        ]);

        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Bagaimana kondisiku?',
            ])
            ->assertOk();

        $system = $this->systemPromptFromLastRequest();

        $this->assertStringContainsString('Tidak ada data pribadi yang diizinkan', $system);
        $this->assertStringNotContainsString('Mood hari ini', $system);
        $this->assertStringNotContainsString('Tugas rahasia Gemini', $system);
    }

    public function test_openai_endpoint_remains_supported(): void
    {
        $this->fakeProvider();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), ['message' => 'Halo OpenAI'])
            ->assertOk();

        Http::assertSent(fn ($request): bool => $request->url()
            === 'https://api.openai.test/v1/chat/completions');
    }

    public function test_missing_api_key_uses_a_fallback_without_calling_the_provider(): void
    {
        config(['services.ai.api_key' => null]);
        Http::fake();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Halo AI',
            ])
            ->assertOk()
            ->assertJsonPath('fallback', true);

        Http::assertNothingSent();
    }

    public function test_gemini_missing_api_key_uses_a_fallback_without_calling_the_provider(): void
    {
        $this->configureGemini();
        config(['services.ai.api_key' => null]);
        Http::fake();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Halo Gemini',
            ])
            ->assertOk()
            ->assertJsonPath('fallback', true);

        Http::assertNothingSent();
    }

    public function test_missing_model_configuration_uses_a_fallback_without_calling_the_provider(): void
    {
        $this->configureGemini();
        config(['services.ai.model' => '']);
        Http::fake();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), [
                'message' => 'Halo Gemini',
            ])
            ->assertOk()
            ->assertJsonPath('fallback', true);

        Http::assertNothingSent();
    }

    public function test_api_key_is_never_exposed_in_responses(): void
    {
        $this->fakeProvider();
        config(['services.ai.api_key' => 'super-secret-key']);

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $responses = [
            $this->actingAs($user)->getJson(route('ai.conversations.index')),
            $this->actingAs($user)->postJson(route('ai.conversations.store'), []),
            $this->actingAs($user)->postJson(
                route('ai.messages.store', $conversation),
                ['message' => 'Halo'],
            ),
        ];

        foreach ($responses as $response) {
            $response->assertSuccessful()->assertDontSee('super-secret-key');
        }
    }

    public function test_user_can_delete_their_conversation_and_messages(): void
    {
        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);
        $conversation->messages()->create(['role' => 'user', 'content' => 'Halo']);

        $this->actingAs($user)
            ->deleteJson(route('ai.conversations.destroy', $conversation))
            ->assertOk()
            ->assertJsonPath('deleted', true);

        $this->assertDatabaseMissing('ai_conversations', ['id' => $conversation->id]);
        $this->assertSame(0, AiMessage::query()->count());
    }

    public function test_ai_endpoints_are_rate_limited_per_user(): void
    {
        config(['services.ai.rate_limit_per_minute' => 1]);
        $this->fakeProvider();

        $user = User::factory()->create();
        $conversation = $this->conversationFor($user);

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), ['message' => 'Satu'])
            ->assertOk();

        $this->actingAs($user)
            ->postJson(route('ai.messages.store', $conversation), ['message' => 'Dua'])
            ->assertTooManyRequests();
    }
}
