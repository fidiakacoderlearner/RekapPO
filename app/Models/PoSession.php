<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class PoSession extends Model {
    use HasFactory, BelongsToUser;
    protected $fillable=['user_id','name','closes_on','delivery_on','notes'];
    protected $casts=['closes_on'=>'date','delivery_on'=>'date'];
    public function orders(){return $this->hasMany(Order::class);}
    public function importBatches(){return $this->hasMany(ImportBatch::class);}
    public function importedMessages(){return $this->hasMany(ImportedMessage::class);}
}
