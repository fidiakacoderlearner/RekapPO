<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('orders', function (Blueprint $t) {
            $t->id(); $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('po_session_id')->constrained()->cascadeOnDelete();
            $t->foreignId('import_batch_id')->nullable()->constrained()->nullOnDelete();
            $t->string('customer_name'); $t->string('customer_phone')->nullable();
            $t->text('notes')->nullable(); $t->string('payment_status')->default('belum');
            $t->unsignedInteger('paid_amount')->default(0); $t->boolean('is_simulation')->default(false);
            $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('orders'); }
};
