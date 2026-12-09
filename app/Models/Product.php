<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class Product extends Model {
    use HasFactory, BelongsToUser;
    protected $fillable=['user_id','name','price','unit','is_active'];
    protected $casts=['is_active'=>'boolean','price'=>'integer'];
    public function aliases(){return $this->hasMany(ProductAlias::class);}
    public function orderItems(){return $this->hasMany(OrderItem::class);}
    public function scopeActive($q){return $q->where('is_active',true);}
}
