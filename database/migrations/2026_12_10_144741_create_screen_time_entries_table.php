<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::create('screen_time_entries', function (Blueprint $table) {
            $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->foreignId('screen_time_import_id')
                ->nullable()
                ->constrained()
                ->nullOnDelete();

            $table->date('recorded_date');
            $table->unsignedInteger('total_duration_minutes');
            $table->string('source_type')->default('manual');
            $table->text('notes')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'recorded_date']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('screen_time_entries');
    }
};
