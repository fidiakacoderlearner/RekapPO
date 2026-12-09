<?php
namespace App\Models;
use Illuminate\Database\Eloquent\Model;
use App\Models\Traits\BelongsToUser;
class UserSetting extends Model {
    use BelongsToUser;
    protected $fillable=['user_id','key','value'];
    protected $casts=['value'=>'array'];
}
