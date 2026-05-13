import { calculateEmployeeDates } from './EmployeeList';

// Declaration for Jest-like testing functions to avoid compilation errors
// when @types/jest or @types/mocha is not installed.
declare const describe: (name: string, fn: () => void) => void;
declare const test: (name: string, fn: () => void) => void;
declare const expect: (actual: any) => {
  toBeNull: () => void;
  toBe: (expected: any) => void;
  not: {
    toBeNull: () => void;
  };
};

describe('calculateEmployeeDates Utility Function', () => {
  
  // Helper to create dates consistently (YYYY-MM-DD)
  const createDate = (dateString: string) => new Date(dateString);

  test('returns null for invalid NIP length', () => {
    expect(calculateEmployeeDates('12345')).toBeNull();
  });

  test('returns null for invalid characters in NIP', () => {
    expect(calculateEmployeeDates('19850315201001100A')).toBeNull();
  });

  test('returns null for invalid month in NIP', () => {
    // Month is digits 13-14. 19850315 2010 13 1001 (13 is invalid month)
    expect(calculateEmployeeDates('198503152010131001')).toBeNull();
  });

  test('calculates KGB correctly for Zulkifli (NIP: 197310072000121001)', () => {
    // NIP: ... 2000 12 ... (Appointment: Dec 2000)
    // Scenario: We are in early 2025.
    // Expected: Next KGB should be Dec 2026. TMT should be Dec 2024.
    
    const refDate = createDate('2025-01-15');
    const result = calculateEmployeeDates('197310072000121001', refDate);
    
    expect(result).not.toBeNull();
    if (result) {
        expect(result.tmtGajiPokokBaru).toBe('2024-12-01');
        expect(result.tanggalKGBBerikutnya).toBe('2026-12-01');
        
        // Masa kerja from Dec 2000 to Jan 2025 -> 24 years, 1 month
        expect(result.masaKerjaGolonganTahun).toBe(24);
        expect(result.masaKerjaGolonganBulan).toBe(1);
    }
  });

  test('calculates KGB correctly for Dewi Lestari (NIP: 199201202015032001)', () => {
    // NIP: ... 2015 03 ... (Appointment: March 2015)
    // Scenario: We are in April 2025.
    // KGB Cycle: 2015 -> 2017 -> 2019 -> 2021 -> 2023 -> 2025 -> 2027
    // Since April 2025 > March 2025, the "Next" KGB is 2027.
    // TMT is March 2025.
    
    const refDate = createDate('2025-04-10');
    const result = calculateEmployeeDates('199201202015032001', refDate);
    
    expect(result).not.toBeNull();
    if (result) {
        expect(result.tmtGajiPokokBaru).toBe('2025-03-01');
        expect(result.tanggalKGBBerikutnya).toBe('2027-03-01');
        
        // Masa kerja from March 2015 to April 2025 -> 10 years, 1 month
        expect(result.masaKerjaGolonganTahun).toBe(10);
        expect(result.masaKerjaGolonganBulan).toBe(1);
    }
  });

  test('handles reference date exactly on KGB date', () => {
    // NIP Appt: 2010-01.
    // Ref Date: 2024-01-01.
    // 2024-01-01 is NOT strictly > 2024-01-01.
    // So next KGB loop finds 2026-01-01.
    // TMT becomes 2024-01-01.
    
    const nip = '198503152010011001';
    const refDate = createDate('2024-01-01');
    const result = calculateEmployeeDates(nip, refDate);
    
    expect(result?.tanggalKGBBerikutnya).toBe('2026-01-01');
    expect(result?.tmtGajiPokokBaru).toBe('2024-01-01');
  });

  test('handles reference date one day before KGB date', () => {
    // NIP Appt: 2010-01.
    // Ref Date: 2023-12-31.
    // Next KGB: 2024-01-01 (> 2023-12-31).
    // TMT: 2022-01-01.
    
    const nip = '198503152010011001';
    const refDate = createDate('2023-12-31');
    const result = calculateEmployeeDates(nip, refDate);
    
    expect(result?.tanggalKGBBerikutnya).toBe('2024-01-01');
    expect(result?.tmtGajiPokokBaru).toBe('2022-01-01');
  });
});