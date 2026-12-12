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
        Schema::table('screen_time_entries', function (Blueprint $table) {
            $table->unique(
                ['user_id', 'recorded_date'],
                'screen_time_entries_user_date_unique',
            );
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('screen_time_entries', function (Blueprint $table) {
            $table->dropUnique('screen_time_entries_user_date_unique');
        });
    }
};
