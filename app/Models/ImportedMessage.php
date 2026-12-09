<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class ImportedMessage extends Model {
    use HasFactory, BelongsToUser;
    protected $fillable=['user_id','po_session_id','order_id','message_hash'];
    public function poSession(){return $this->belongsTo(PoSession::class);}
    public function order(){return $this->belongsTo(Order::class);}
}
