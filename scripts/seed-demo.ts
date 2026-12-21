#!/usr/bin/env node
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { and, eq } from "drizzle-orm";
import {
  importBatches,
  importedMessages,
  orderItems,
  orders,
  poSessions,
  productAliases,
  products,
  user,
} from "../src/db/schema";
import { db, pool } from "../src/lib/db";
import { normalize } from "../src/lib/domain/parser/normalize";

export type DemoCatalogProduct = {
  id: number;
  name: string;
  price: number;
  unit: string | null;
  aliases: string[];
};

export type DemoSeedOrder = {
  seedKey: string;
  customerName: string;
  customerPhone: string | null;
  notes: string | null;
  paymentStatus: "belum" | "dp" | "lunas";
  paidAmount: number;
  isSimulation: true;
  messageHash: string;
  items: {
    productName: string;
    rawText: string;
    qty: number;
    matchConfidence: "tinggi" | "sedang";
    needsReview: boolean;
  }[];
};

export type DemoSeedPlan = {
  catalogProducts: DemoCatalogProduct[];
  populatedSession: {
    name: string;
    closesOn: string;
    deliveryOn: string;
    notes: string;
  };
  emptySession: {
    name: string;
    closesOn: string;
    deliveryOn: string;
    notes: string;
  };
  populatedOrders: DemoSeedOrder[];
};

function sha256(input: string): string {
  return createHash("sha256").update(input, "utf8").digest("hex");
}

export function buildDemoSeedPlan(): DemoSeedPlan {
  const catalogPath = new URL("../tests/fixtures/catalog.json", import.meta.url);
  const parsedCatalog = JSON.parse(readFileSync(catalogPath, "utf8")) as {
    products: DemoCatalogProduct[];
  };

  // Semua nama, catatan, dan pesanan bersifat fiktif dan berlabel DATA SIMULASI.
  const populatedOrders: DemoSeedOrder[] = [
    {
      seedKey: "demo-order-1",
      customerName: "Rina (Simulasi)",
      customerPhone: null,
      notes: "DATA SIMULASI: ambil sore pukul 16.00 WIB",
      paymentStatus: "lunas",
      paidAmount: 151000,
      isSimulation: true,
      messageHash: sha256("DATA_SIMULASI|demo-order-1|rina"),
      items: [
        {
          productName: "Brownies Coklat",
          rawText: "3x brownies coklat",
          qty: 3,
          matchConfidence: "tinggi",
          needsReview: false,
        },
        {
          productName: "Risol Mayo",
          rawText: "2 risol mayo",
          qty: 2,
          matchConfidence: "tinggi",
          needsReview: false,
        },
      ],
    },
    {
      seedKey: "demo-order-2",
      customerName: "Budi (Simulasi)",
      customerPhone: null,
      notes: "DATA SIMULASI: tanpa sambal tambahan",
      paymentStatus: "lunas",
      paidAmount: 120000,
      isSimulation: true,
      messageHash: sha256("DATA_SIMULASI|demo-order-2|budi"),
      items: [
        {
          productName: "Brownies Keju",
          rawText: "2 box brownis keju",
          qty: 2,
          matchConfidence: "sedang",
          needsReview: false,
        },
        {
          productName: "Lemper Ayam",
          rawText: "4 lemper ayam",
          qty: 4,
          matchConfidence: "tinggi",
          needsReview: false,
        },
      ],
    },
    {
      seedKey: "demo-order-3",
      customerName: "Sari (Simulasi)",
      customerPhone: null,
      notes: null,
      paymentStatus: "lunas",
      paidAmount: 55000,
      isSimulation: true,
      messageHash: sha256("DATA_SIMULASI|demo-order-3|sari"),
      items: [
        {
          productName: "Risol Mayo",
          rawText: "5 risol mayo",
          qty: 5,
          matchConfidence: "tinggi",
          needsReview: false,
        },
        {
          productName: "Es Teh Manis",
          rawText: "3 es teh manis",
          qty: 3,
          matchConfidence: "tinggi",
          needsReview: false,
        },
      ],
    },
    {
      seedKey: "demo-order-4",
      customerName: "Dedi (Simulasi)",
      customerPhone: null,
      notes: "DATA SIMULASI: alamat contoh blok A no 1",
      paymentStatus: "dp",
      paidAmount: 100000,
      isSimulation: true,
      messageHash: sha256("DATA_SIMULASI|demo-order-4|dedi"),
      items: [
        {
          productName: "Bolu Pandan",
          rawText: "2 bolu pandan",
          qty: 2,
          matchConfidence: "tinggi",
          needsReview: false,
        },
        {
          productName: "Lapis Legit",
          rawText: "1 lapis legit",
          qty: 1,
          matchConfidence: "tinggi",
          needsReview: false,
        },
      ],
    },
    {
      seedKey: "demo-order-5",
      customerName: "Eka (Simulasi)",
      customerPhone: null,
      notes: "DATA SIMULASI: kirim bersama pesanan pagi",
      paymentStatus: "dp",
      paidAmount: 75000,
      isSimulation: true,
      messageHash: sha256("DATA_SIMULASI|demo-order-5|eka"),
      items: [
        {
          productName: "Pisang Bakar Coklat",
          rawText: "4 pisang bakar coklat",
          qty: 4,
          matchConfidence: "tinggi",
          needsReview: false,
        },
        {
          productName: "Brownies Coklat",
          rawText: "2 brownies coklat",
          qty: 2,
          matchConfidence: "tinggi",
          needsReview: false,
        },
      ],
    },
    {
      seedKey: "demo-order-6",
      customerName: "Fajar (Simulasi)",
      customerPhone: null,
      notes: "DATA SIMULASI: bayar saat ambil",
      paymentStatus: "belum",
      paidAmount: 0,
      isSimulation: true,
      messageHash: sha256("DATA_SIMULASI|demo-order-6|fajar"),
      items: [
        {
          productName: "Bolu Keju",
          rawText: "1 bolu keju",
          qty: 1,
          matchConfidence: "tinggi",
          needsReview: false,
        },
        {
          productName: "Es Teh Manis",
          rawText: "2 es teh manis",
          qty: 2,
          matchConfidence: "sedang",
          needsReview: true,
        },
      ],
    },
  ];

  return {
    catalogProducts: parsedCatalog.products,
    populatedSession: {
      name: "[DATA SIMULASI] PO Kue Pekan Lalu",
      closesOn: "2026-12-18",
      deliveryOn: "2026-12-20",
      notes:
        "DATA SIMULASI: sesi contoh berisi pesanan fiktif yang sudah disetujui dengan campuran status bayar.",
    },
    emptySession: {
      name: "[DATA SIMULASI] PO Demo Langsung",
      closesOn: "2026-12-28",
      deliveryOn: "2026-12-30",
      notes:
        "DATA SIMULASI: sesi kosong siap pakai untuk demo tempel chat langsung di depan juri.",
    },
    populatedOrders,
  };
}

export async function runDemoSeed(targetEmail: string): Promise<void> {
  const email = targetEmail.trim().toLowerCase();
  if (!email) {
    throw new Error(
      "Email penjual demo wajib diisi lewat argumen CLI atau env DEMO_SELLER_EMAIL.",
    );
  }

  const [seller] = await db
    .select({ id: user.id, name: user.name, email: user.email })
    .from(user)
    .where(eq(user.email, email));

  if (!seller) {
    throw new Error(
      `Akun penjual demo dengan email "${email}" belum terdaftar. Daftarkan dulu lewat halaman /register.`,
    );
  }

  const plan = buildDemoSeedPlan();

  await db.transaction(async (tx) => {
    // 1. Pastikan katalog produk fiktif + alias ternormalisasi tersedia (idempoten).
    const productByName = new Map<string, { id: number; price: number }>();

    for (const prod of plan.catalogProducts) {
      await tx
        .insert(products)
        .values({
          userId: seller.id,
          name: prod.name,
          price: prod.price,
          unit: prod.unit,
          isActive: true,
        })
        .onConflictDoNothing({ target: [products.userId, products.name] });

      const [savedProduct] = await tx
        .select({ id: products.id, price: products.price })
        .from(products)
        .where(
          and(eq(products.userId, seller.id), eq(products.name, prod.name)),
        );

      if (!savedProduct) {
        continue;
      }
      productByName.set(prod.name, savedProduct);

      for (const rawAlias of prod.aliases) {
        const normalizedAlias = normalize(rawAlias);
        if (!normalizedAlias) {
          continue;
        }
        await tx
          .insert(productAliases)
          .values({
            userId: seller.id,
            productId: savedProduct.id,
            alias: normalizedAlias,
          })
          .onConflictDoNothing({
            target: [productAliases.userId, productAliases.alias],
          });
      }
    }

    // 2. Pastikan sesi PO lama terisi ada (idempoten).
    let [populatedPo] = await tx
      .select({ id: poSessions.id })
      .from(poSessions)
      .where(
        and(
          eq(poSessions.userId, seller.id),
          eq(poSessions.name, plan.populatedSession.name),
        ),
      );

    if (!populatedPo) {
      [populatedPo] = await tx
        .insert(poSessions)
        .values({
          userId: seller.id,
          ...plan.populatedSession,
        })
        .returning({ id: poSessions.id });
    }

    const existingDemoOrders = await tx
      .select({ id: orders.id })
      .from(orders)
      .where(
        and(
          eq(orders.userId, seller.id),
          eq(orders.poSessionId, populatedPo.id),
        ),
      );

    if (existingDemoOrders.length === 0) {
      const [batch] = await tx
        .insert(importBatches)
        .values({
          userId: seller.id,
          poSessionId: populatedPo.id,
          rawText: null,
          parsedJson: { version: "1.0", messages_total: plan.populatedOrders.length, orders: [], ignored: [], stats: { items_total: 0, items_tinggi: 0, items_sedang: 0, items_rendah: 0, items_tidak_dikenali: 0, orders_duplicate: 0 } },
          statsJson: { items_total: 0, items_tinggi: 0, items_sedang: 0, items_rendah: 0, items_tidak_dikenali: 0, orders_duplicate: 0 },
          status: "approved",
          approvedAt: new Date(),
        })
        .returning({ id: importBatches.id });

      for (const demoOrder of plan.populatedOrders) {
        const [createdOrder] = await tx
          .insert(orders)
          .values({
            userId: seller.id,
            poSessionId: populatedPo.id,
            importBatchId: batch.id,
            customerName: demoOrder.customerName,
            customerPhone: demoOrder.customerPhone,
            notes: demoOrder.notes,
            paymentStatus: demoOrder.paymentStatus,
            paidAmount: demoOrder.paidAmount,
            isSimulation: true,
          })
          .returning({ id: orders.id });

        for (const item of demoOrder.items) {
          const catalogProduct = productByName.get(item.productName);
          if (!catalogProduct) {
            throw new Error(`Produk simulasi "${item.productName}" tidak ditemukan.`);
          }
          await tx.insert(orderItems).values({
            orderId: createdOrder.id,
            productId: catalogProduct.id,
            rawText: item.rawText,
            qty: item.qty,
            unitPriceSnapshot: catalogProduct.price,
            matchConfidence: item.matchConfidence,
            needsReview: item.needsReview,
          });
        }

        await tx
          .insert(importedMessages)
          .values({
            userId: seller.id,
            poSessionId: populatedPo.id,
            orderId: createdOrder.id,
            messageHash: demoOrder.messageHash,
          })
          .onConflictDoNothing({
            target: [
              importedMessages.poSessionId,
              importedMessages.messageHash,
            ],
          });
      }
      console.log(
        `Berhasil menyisipkan ${plan.populatedOrders.length} pesanan DATA SIMULASI ke sesi "${plan.populatedSession.name}" (PO #${populatedPo.id}).`,
      );
    } else {
      console.log(
        `Sesi "${plan.populatedSession.name}" (PO #${populatedPo.id}) sudah memiliki ${existingDemoOrders.length} pesanan, melewati duplikasi.`,
      );
    }

    // 3. Pastikan sesi PO baru KOSONG untuk demo langsung ada (idempoten).
    let [emptyPo] = await tx
      .select({ id: poSessions.id })
      .from(poSessions)
      .where(
        and(
          eq(poSessions.userId, seller.id),
          eq(poSessions.name, plan.emptySession.name),
        ),
      );

    if (!emptyPo) {
      [emptyPo] = await tx
        .insert(poSessions)
        .values({
          userId: seller.id,
          ...plan.emptySession,
        })
        .returning({ id: poSessions.id });
      console.log(
        `Berhasil membuat sesi demo kosong "${plan.emptySession.name}" (PO #${emptyPo.id}).`,
      );
    } else {
      console.log(
        `Sesi demo kosong "${plan.emptySession.name}" (PO #${emptyPo.id}) sudah tersedia.`,
      );
    }
  });
}

const isDirectExecution =
  Boolean(process.argv[1]) &&
  path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectExecution) {
  const emailArg = process.argv[2] ?? process.env.DEMO_SELLER_EMAIL ?? "";
  runDemoSeed(emailArg)
    .then(() => {
      console.log("Seed demo selesai.");
    })
    .catch((error: unknown) => {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`Gagal menjalankan seed demo: ${message}`);
      process.exitCode = 1;
    })
    .finally(async () => {
      await pool.end();
    });
}
