<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('po_sessions', function (Blueprint $t) {
            $t->id(); $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name'); $t->date('closes_on'); $t->date('delivery_on')->nullable();
            $t->text('notes')->nullable(); $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('po_sessions'); }
};
