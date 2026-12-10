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
        Schema::create('screen_time_imports', function (Blueprint $table) {
             $table->id();

            $table->foreignId('user_id')
                ->constrained()
                ->cascadeOnDelete();

            $table->string('source_type');
            $table->string('status')->default('pending');
            $table->string('original_filename')->nullable();
            $table->timestamp('imported_at')->nullable();
            $table->unsignedInteger('rows_imported')->default(0);
            $table->text('error_message')->nullable();
            $table->jsonb('metadata')->nullable();

            $table->timestamps();

            $table->index(['user_id', 'created_at']);
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('screen_time_imports');
    }
};
