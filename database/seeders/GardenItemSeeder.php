<?php

namespace Database\Seeders;

use App\Models\GardenItem;
use Illuminate\Database\Seeder;

class GardenItemSeeder extends Seeder
{
    public function run(): void
    {
        $items = [
            [
                'name' => 'Pakis Sage',
                'description' => 'Menghijaukan sudut teduh',
                'item_type' => 'plant',
                'cost_points' => 60,
                'asset_key' => 'sage',
                'rarity' => 'common',
            ],
            [
                'name' => 'Pohon Zaitun',
                'description' => 'Simbol ketenangan harian',
                'item_type' => 'plant',
                'cost_points' => 100,
                'asset_key' => 'olive',
                'rarity' => 'rare',
            ],
            [
                'name' => 'Batu Pijakan',
                'description' => 'Jalur refleksi pagi',
                'item_type' => 'structure',
                'cost_points' => 70,
                'asset_key' => 'stones',
                'rarity' => 'common',
            ],
            [
                'name' => 'Pot Terakota',
                'description' => 'Sentuhan hangat alami',
                'item_type' => 'decor',
                'cost_points' => 50,
                'asset_key' => 'terracotta',
                'rarity' => 'common',
            ],
            [
                'name' => 'Lentera Taman',
                'description' => 'Cahaya lembut sore hari',
                'item_type' => 'decor',
                'cost_points' => 80,
                'asset_key' => 'lantern',
                'rarity' => 'common',
            ],
            [
                'name' => 'Kolam Teratai',
                'description' => 'Suasana air yang menenangkan',
                'item_type' => 'structure',
                'cost_points' => 120,
                'asset_key' => 'pond',
                'rarity' => 'rare',
            ],
        ];

        foreach ($items as $item) {
            GardenItem::query()->updateOrCreate(
                ['asset_key' => $item['asset_key']],
                $item + ['is_active' => true],
            );
        }
    }
}
