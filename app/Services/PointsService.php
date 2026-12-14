<?php

namespace App\Services;

use App\Enums\PointsTransactionType;
use App\Models\PointsTransaction;
use App\Models\User;
use Illuminate\Database\Eloquent\Collection;
use Illuminate\Database\QueryException;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

/**
 * Single source of truth for the points balance.
 *
 * The balance is never stored separately: it is always derived from the
 * points_transactions ledger. Every write is wrapped in a transaction and
 * guarded by the unique (user_id, source_type, source_id, transaction_type)
 * index so rewards can never be double-credited.
 */
class PointsService
{
    public function __construct(private readonly GardenActivityService $gardenActivity) {}

    public function balanceFor(User $user): int
    {
        $earned = (int) $user->pointsTransactions()
            ->where('transaction_type', PointsTransactionType::Earn->value)
            ->sum('amount');
        $spent = (int) $user->pointsTransactions()
            ->where('transaction_type', PointsTransactionType::Spend->value)
            ->sum('amount');

        return $earned - $spent;
    }

    /**
     * @return array{balance: int, earned: int, spent: int}
     */
    public function summaryFor(User $user): array
    {
        $earned = (int) $user->pointsTransactions()
            ->where('transaction_type', PointsTransactionType::Earn->value)
            ->sum('amount');
        $spent = (int) $user->pointsTransactions()
            ->where('transaction_type', PointsTransactionType::Spend->value)
            ->sum('amount');

        return [
            'balance' => $earned - $spent,
            'earned' => $earned,
            'spent' => $spent,
        ];
    }

    /**
     * @return Collection<int, PointsTransaction>
     */
    public function transactionsFor(User $user, int $limit = 20): Collection
    {
        return $user->pointsTransactions()
            ->latest('id')
            ->limit(max(1, $limit))
            ->get();
    }

    /**
     * Credit points once per source. Repeated calls with the same source return
     * the existing ledger row instead of creating a duplicate.
     *
     * @param  array<string, mixed>  $metadata
     */
    public function award(
        User $user,
        int $amount,
        string $sourceType,
        ?int $sourceId,
        ?string $description = null,
        array $metadata = [],
    ): PointsTransaction {
        if ($amount <= 0) {
            throw ValidationException::withMessages([
                'points' => 'Jumlah poin reward harus lebih dari 0.',
            ]);
        }

        return DB::transaction(function () use (
            $user,
            $amount,
            $sourceType,
            $sourceId,
            $description,
            $metadata,
        ): PointsTransaction {
            $this->lockUser($user);

            if ($sourceId !== null) {
                $existing = $this->transactionForSource(
                    $user,
                    PointsTransactionType::Earn,
                    $sourceType,
                    $sourceId,
                );

                if ($existing !== null) {
                    return $existing;
                }
            }

            try {
                $transaction = $user->pointsTransactions()->create([
                    'transaction_type' => PointsTransactionType::Earn->value,
                    'amount' => $amount,
                    'source_type' => $sourceType,
                    'source_id' => $sourceId,
                    'description' => $description,
                    'metadata' => $metadata === [] ? null : $metadata,
                ]);
            } catch (QueryException $exception) {
                // A concurrent request may have won the unique race.
                if ($sourceId !== null) {
                    $existing = $this->transactionForSource(
                        $user,
                        PointsTransactionType::Earn,
                        $sourceType,
                        $sourceId,
                    );

                    if ($existing !== null) {
                        return $existing;
                    }
                }

                throw $exception;
            }

            $this->gardenActivity->recordPointsAward($user, $amount);

            return $transaction;
        });
    }

    /**
     * Debit points, refusing to take the balance below zero.
     *
     * A non-null source makes the spend idempotent at the database level, so a
     * retried purchase cannot deduct points twice.
     *
     * @param  array<string, mixed>  $metadata
     */
    public function spend(
        User $user,
        int $amount,
        string $sourceType,
        ?int $sourceId,
        ?string $description = null,
        array $metadata = [],
    ): PointsTransaction {
        if ($amount <= 0) {
            throw ValidationException::withMessages([
                'points' => 'Jumlah poin yang digunakan harus lebih dari 0.',
            ]);
        }

        return DB::transaction(function () use (
            $user,
            $amount,
            $sourceType,
            $sourceId,
            $description,
            $metadata,
        ): PointsTransaction {
            $this->lockUser($user);

            if ($sourceId !== null) {
                $existing = $this->transactionForSource(
                    $user,
                    PointsTransactionType::Spend,
                    $sourceType,
                    $sourceId,
                );

                if ($existing !== null) {
                    throw ValidationException::withMessages([
                        'points' => 'Transaksi poin ini sudah pernah diproses.',
                    ]);
                }
            }

            if ($this->balanceFor($user) < $amount) {
                throw ValidationException::withMessages([
                    'points' => 'Poin kamu belum cukup untuk melakukan transaksi ini.',
                ]);
            }

            try {
                return $user->pointsTransactions()->create([
                    'transaction_type' => PointsTransactionType::Spend->value,
                    'amount' => $amount,
                    'source_type' => $sourceType,
                    'source_id' => $sourceId,
                    'description' => $description,
                    'metadata' => $metadata === [] ? null : $metadata,
                ]);
            } catch (QueryException $exception) {
                if ($sourceId !== null) {
                    $existing = $this->transactionForSource(
                        $user,
                        PointsTransactionType::Spend,
                        $sourceType,
                        $sourceId,
                    );

                    if ($existing !== null) {
                        throw ValidationException::withMessages([
                            'points' => 'Transaksi poin ini sudah pernah diproses.',
                        ]);
                    }
                }

                throw $exception;
            }
        });
    }

    private function transactionForSource(
        User $user,
        PointsTransactionType $type,
        string $sourceType,
        int $sourceId,
    ): ?PointsTransaction {
        return $user->pointsTransactions()
            ->where('transaction_type', $type->value)
            ->where('source_type', $sourceType)
            ->where('source_id', $sourceId)
            ->first();
    }

    private function lockUser(User $user): void
    {
        User::query()
            ->whereKey($user->getKey())
            ->lockForUpdate()
            ->firstOrFail();
    }
}
