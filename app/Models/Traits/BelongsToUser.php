<?php
namespace App\Models\Traits;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Support\Facades\Auth;
trait BelongsToUser {
    protected static function booted(): void {
        static::addGlobalScope('user', function (Builder $b) {
            if (Auth::check()) $b->where($b->getModel()->getTable().'.user_id', Auth::id());
        });
        static::creating(function ($m) {
            if (empty($m->user_id) && Auth::check()) $m->user_id = Auth::id();
        });
    }
    public function user() { return $this->belongsTo(\App\Models\User::class); }
}
