<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('products', function (Blueprint $t) {
            $t->id(); $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('name'); $t->unsignedInteger('price')->default(0);
            $t->string('unit')->nullable(); $t->boolean('is_active')->default(true);
            $t->timestamps(); $t->unique(['user_id','name']);
        });
    }
    public function down(): void { Schema::dropIfExists('products'); }
};
