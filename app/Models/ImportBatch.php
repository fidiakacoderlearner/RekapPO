<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class ImportBatch extends Model {
    use HasFactory, BelongsToUser;
    protected $fillable=['user_id','po_session_id','raw_text','parsed_json','stats_json','status','approved_at'];
    protected $casts=['parsed_json'=>'array','stats_json'=>'array','approved_at'=>'datetime'];
    public function poSession(){return $this->belongsTo(PoSession::class);}
    public function orders(){return $this->hasMany(Order::class,'import_batch_id');}
}
