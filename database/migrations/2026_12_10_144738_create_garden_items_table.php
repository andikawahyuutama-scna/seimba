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
        Schema::create('garden_items', function (Blueprint $table) {
             $table->id();

            $table->string('name');
            $table->text('description')->nullable();
            $table->string('item_type');
            $table->unsignedInteger('cost_points')->default(0);
            $table->string('asset_key')->nullable();
            $table->string('rarity')->default('common');
            $table->boolean('is_active')->default(true);

            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('garden_items');
    }
};
