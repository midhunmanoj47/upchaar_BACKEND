// lib/upchaarId.js — UPCHAAR ID generator: UPC-YYYY-NNNNN
import prisma from './prisma.js';

export async function generateUpchaarId() {
    const year = new Date().getFullYear();
    const count = await prisma.patient.count();
    const serial = String(count + 1).padStart(5, '0');
    return `UPC-${year}-${serial}`;
}
