<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class ProductAlias extends Model {
    use HasFactory, BelongsToUser;
    protected $fillable=['user_id','product_id','alias'];
    public function product(){return $this->belongsTo(Product::class);}
}
