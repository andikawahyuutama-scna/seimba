<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Additive only: this table stores active time on the SEIMBA website and
     * never writes to the existing manual/imported screen_time_* tables.
     */
    public function up(): void
    {
        Schema::create('screen_time_activity_chunks', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->uuid('chunk_uuid');
            $table->timestamp('started_at');
            $table->timestamp('ended_at');
            $table->unsignedInteger('duration_seconds');
            $table->string('timezone', 64);
            $table->date('recorded_date');
            $table->string('reason', 20);

            $table->timestamps();

            // Idempotency is enforced by the database, not only by the client.
            $table->unique(
                ['user_id', 'chunk_uuid'],
                'screen_time_activity_user_chunk_unique',
            );
            $table->index(['user_id', 'recorded_date']);
            $table->index(['user_id', 'started_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('screen_time_activity_chunks');
    }
};
