<?php
namespace App\Models;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
class User extends Authenticatable {
    use HasFactory, Notifiable;
    protected $fillable = ['name','email','password','seller_display_name'];
    protected $hidden = ['password','remember_token'];
    protected function casts(): array { return ['password'=>'hashed']; }
    public function products(){return $this->hasMany(Product::class);}
    public function aliases(){return $this->hasMany(ProductAlias::class);}
    public function poSessions(){return $this->hasMany(PoSession::class);}
    public function importBatches(){return $this->hasMany(ImportBatch::class);}
    public function orders(){return $this->hasMany(Order::class);}
    public function settings(){return $this->hasMany(UserSetting::class);}
}
