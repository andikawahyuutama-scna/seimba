<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * Challenges expose a default target, but the Digital Detox UI lets each
     * user tune the session target and duration. Those overrides belong to the
     * participation row, not the shared challenge catalogue.
     */
    public function up(): void
    {
        Schema::table('user_challenges', function (Blueprint $table) {
            $table->unsignedInteger('target_sessions')->nullable();
            $table->unsignedInteger('duration_minutes')->nullable();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('user_challenges', function (Blueprint $table) {
            $table->dropColumn(['target_sessions', 'duration_minutes']);
        });
    }
};
