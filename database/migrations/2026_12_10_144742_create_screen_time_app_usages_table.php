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
        Schema::create('screen_time_app_usages', function (Blueprint $table) {
             $table->id();

            $table->foreignId('screen_time_entry_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('app_name');
            $table->string('category')->nullable();
            $table->unsignedInteger('duration_minutes');

            $table->timestamps();

            $table->index('category');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('screen_time_app_usages');
    }
};
