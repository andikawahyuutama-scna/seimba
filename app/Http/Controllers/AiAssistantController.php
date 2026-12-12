<?php

namespace App\Http\Controllers;

use App\Http\Requests\CreateAiConversationRequest;
use App\Http\Requests\SendAiMessageRequest;
use App\Models\AiConversation;
use App\Services\AiAssistantService;
use App\Services\PrivacyService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Log;
use Throwable;

class AiAssistantController extends Controller
{
    public function __construct(
        private readonly AiAssistantService $assistant,
        private readonly PrivacyService $privacy,
    ) {}

    public function index(Request $request): JsonResponse
    {
        return response()->json([
            'conversations' => $this->assistant->conversationsFor($request->user()),
            'consents' => $this->privacy->consentStateFor($request->user()),
            'limits' => $this->limits(),
        ]);
    }

    public function store(CreateAiConversationRequest $request): JsonResponse
    {
        $conversation = $this->assistant->createConversation(
            $request->user(),
            $request->validated('title'),
        );

        return response()->json([
            'conversation' => $this->assistant->summary($conversation),
        ], 201);
    }

    public function show(Request $request, AiConversation $conversation): JsonResponse
    {
        $this->authorize('view', $conversation);

        return response()->json([
            'conversation' => $this->assistant->conversationPayload($conversation),
            'limits' => $this->limits(),
        ]);
    }

    public function message(
        SendAiMessageRequest $request,
        AiConversation $conversation,
    ): JsonResponse {
        try {
            $result = $this->assistant->sendMessage(
                $request->user(),
                $conversation,
                $request->validated('message'),
            );
        } catch (Throwable $exception) {
            Log::error('AI message processing failed.', [
                'conversation_id' => $conversation->id,
                'exception' => $exception::class,
            ]);

            return response()->json([
                'message' => 'Pesan belum dapat diproses. Silakan coba lagi.',
            ], 503);
        }

        return response()->json($result);
    }

    public function destroy(Request $request, AiConversation $conversation): JsonResponse
    {
        $this->authorize('delete', $conversation);

        $this->assistant->deleteConversation($conversation);

        return response()->json(['deleted' => true]);
    }

    /**
     * @return array{maxMessageLength: int}
     */
    private function limits(): array
    {
        return [
            'maxMessageLength' => max(1, (int) config('services.ai.max_message_length', 1200)),
        ];
    }
}
