import { describe, expect, it } from "vitest";
import { clean, normalize } from "@/lib/domain/parser/normalize";

describe("clean", () => {
  it("menyamakan CRLF dan CR menjadi LF tanpa membuang baris", () => {
    expect(clean("baris1\r\nbaris2\rbaris3")).toBe(
      "baris1\nbaris2\nbaris3",
    );
  });

  it("mengganti spasi tak terputus dengan spasi biasa", () => {
    expect(clean("\u00A0Brownies\u00A0Coklat\u00A0")).toBe(
      "Brownies Coklat",
    );
  });

  it("membuang zero-width space, BOM, dan penanda arah", () => {
    expect(clean("\uFEFF\u200BHalo\u200B\u202E kak\u202C")).toBe(
      "Halo kak",
    );
  });

  it("meringkas spasi dan tab berurutan", () => {
    expect(clean("  dua   spasi\t\tdan tab  ")).toBe("dua spasi dan tab");
  });

  it("mempertahankan pemisah koma, titik koma, plus, ampersand, dan titik dua", () => {
    expect(clean("a, b; c + d & e: f")).toBe("a, b; c + d & e: f");
  });

  it("mempertahankan baris kosong sebagai pemisah blok", () => {
    expect(clean("blok satu\n\nblok dua")).toBe("blok satu\n\nblok dua");
  });

  it("tidak mengubah pemisah baris Unicode menjadi teks", () => {
    expect(clean("satu\u2028dua\u2029tiga")).toBe("satu\ndua\ntiga");
  });
});

describe("normalize", () => {
  it("mengubah ke huruf kecil dan membuang tanda baca", () => {
    expect(normalize("HeLLo, Dunia! 123?")).toBe("hello dunia 123");
  });

  it("membuang emoji", () => {
    expect(normalize("brownies 🍫🥥 enak")).toBe("brownies enak");
  });

  it("meringkas spasi berurutan dan memangkas ujung", () => {
    expect(normalize("  brownis    coklat  ")).toBe("brownis coklat");
  });

  it("mengubah huruf sama berulang tiga kali atau lebih menjadi satu", () => {
    expect(normalize("browniesss")).toBe("brownies");
    expect(normalize("yaaaay")).toBe("yay");
  });

  it("mempertahankan dua huruf berulang", () => {
    expect(normalize("browniess")).toBe("browniess");
  });

  it("mempertahankan angka dan huruf beraksen", () => {
    expect(normalize("Café 3 Rasa")).toBe("café 3 rasa");
  });

  it("membuang karakter tak terlihat sebelum normalisasi", () => {
    expect(normalize("\uFEFF\u200BEs\u200B Teh")).toBe("es teh");
  });

  it("menghasilkan string kosong untuk teks tanpa huruf/angka", () => {
    expect(normalize("!!! ??? 🍰")).toBe("");
  });

  it("deterministik: dua pemanggilan menghasilkan nilai sama", () => {
    const input = "  Browniesss   Coklaaat!!! 🍫 ";
    expect(normalize(input)).toBe(normalize(input));
  });
});
