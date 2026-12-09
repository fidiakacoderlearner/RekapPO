<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
return new class extends Migration {
    public function up(): void {
        Schema::create('import_batches', function (Blueprint $t) {
            $t->id(); $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->foreignId('po_session_id')->constrained()->cascadeOnDelete();
            $t->longText('raw_text')->nullable(); $t->json('parsed_json'); $t->json('stats_json')->nullable();
            $t->string('status')->default('staged'); $t->timestamp('approved_at')->nullable(); $t->timestamps();
        });
    }
    public function down(): void { Schema::dropIfExists('import_batches'); }
};
