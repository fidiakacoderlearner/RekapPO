<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
class OrderItem extends Model {
    use HasFactory;
    protected $fillable=['order_id','product_id','raw_text','qty','unit_price_snapshot','match_confidence','needs_review'];
    protected $casts=['qty'=>'integer','unit_price_snapshot'=>'integer','needs_review'=>'boolean'];
    public function order(){return $this->belongsTo(Order::class);}
    public function product(){return $this->belongsTo(Product::class);}
}
