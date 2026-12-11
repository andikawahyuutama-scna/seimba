<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     *
     * The points ledger was empty at the time this migration was added, so the
     * unique index can be introduced without risking existing data.
     */
    public function up(): void
    {
        Schema::table('points_transactions', function (Blueprint $table) {
            $table->unique(
                ['user_id', 'source_type', 'source_id', 'transaction_type'],
                'points_transactions_source_unique',
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('points_transactions', function (Blueprint $table) {
            $table->dropUnique('points_transactions_source_unique');
        });
    }
};
