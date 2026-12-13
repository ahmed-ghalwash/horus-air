import { describe, expect, it } from "vitest";
import { detectLang, parseBrand, parseDate, parsePassengers, parseRoute } from "@/lib/assistant";

const AIRPORTS = [
  { iata: "CAI", city: "Cairo" },
  { iata: "JED", city: "Jeddah" },
  { iata: "DXB", city: "Dubai" },
  { iata: "HRG", city: "Hurghada" },
];

describe("assistant language detection", () => {
  it("detects Arabic script", () => {
    expect(detectLang("رحلات من القاهرة لجدة")).toBe("ar");
    expect(detectLang("flights to Jeddah")).toBe("en");
  });
});

describe("route parsing", () => {
  it("reads English city names in order", () => {
    expect(parseRoute("flights from Cairo to Jeddah", AIRPORTS)).toEqual({ from: "CAI", to: "JED" });
  });

  it("reads IATA pairs", () => {
    expect(parseRoute("CAI-DXB tomorrow", AIRPORTS)).toEqual({ from: "CAI", to: "DXB" });
  });

  it("reads Arabic city names", () => {
    expect(parseRoute("رحلات من القاهرة لدبي", AIRPORTS)).toEqual({ from: "CAI", to: "DXB" });
  });

  it("returns only an origin when the destination is missing", () => {
    expect(parseRoute("flights from Cairo", AIRPORTS)).toEqual({ from: "CAI", to: undefined });
  });
});

describe("date parsing", () => {
  const today = "2026-12-13";

  it("understands today, tomorrow and the day after", () => {
    expect(parseDate("today", today)).toBe("2026-12-13");
    expect(parseDate("tomorrow", today)).toBe("2026-12-14");
    expect(parseDate("بكرة", today)).toBe("2026-12-14");
    expect(parseDate("day after tomorrow", today)).toBe("2026-12-15");
  });

  it("understands explicit dates", () => {
    expect(parseDate("on 2026-12-20", today)).toBe("2026-12-20");
    expect(parseDate("20 December", today)).toBe("2026-12-20");
    expect(parseDate("20/12", today)).toBe("2026-12-20");
  });

  it("falls back to today when nothing is said", () => {
    expect(parseDate("flights to Jeddah", today)).toBe(today);
  });
});

describe("passenger and cabin parsing", () => {
  it("counts passengers from several phrasings", () => {
    expect(parsePassengers("for 3 people")).toBe(3);
    expect(parsePassengers("2 passengers to Jeddah")).toBe(2);
    expect(parsePassengers("رحلة لـ4 أفراد")).toBe(4);
    expect(parsePassengers("flights to Jeddah")).toBe(1);
  });

  it("caps the party at nine travellers", () => {
    expect(parsePassengers("for 25 people")).toBe(9);
  });

  it("detects the requested cabin", () => {
    expect(parseBrand("business class please")).toBe("BUSINESS");
    expect(parseBrand("the cheapest light fare")).toBe("ECONOMY_LIGHT");
    expect(parseBrand("flex please")).toBe("ECONOMY_FLEX");
    expect(parseBrand("anything")).toBeUndefined();
  });
});
