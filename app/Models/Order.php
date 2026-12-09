<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class Order extends Model {
    use HasFactory, BelongsToUser;
    protected $fillable=['user_id','po_session_id','import_batch_id','customer_name','customer_phone','notes','payment_status','paid_amount','is_simulation'];
    protected $casts=['is_simulation'=>'boolean','paid_amount'=>'integer'];
    public function poSession(){return $this->belongsTo(PoSession::class);}
    public function importBatch(){return $this->belongsTo(ImportBatch::class);}
    public function items(){return $this->hasMany(OrderItem::class);}
    public function importedMessages(){return $this->hasMany(ImportedMessage::class);}
    public function total(): int { return (int) $this->items->sum(fn($i)=>$i->qty*$i->unit_price_snapshot); }
    public function sisa(): int { return max(0,$this->total()-(int)$this->paid_amount); }
}
