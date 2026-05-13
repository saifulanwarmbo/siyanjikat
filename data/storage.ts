
import { Pegawai, SuratKeputusan, KenaikanGajiBerkala } from '../types';
import { db } from '../firebase';
import { collection, doc, setDoc, deleteDoc, getDocs, writeBatch } from 'firebase/firestore';

const PEGAWAI_COLLECTION = 'pegawai';
const SK_COLLECTION = 'sk';
const KGB_COLLECTION = 'kgb';
const TEMPLATE_COLLECTION = 'templates';

// --- PEGAWAI ---
export const getPegawaiData = async (): Promise<Pegawai[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, PEGAWAI_COLLECTION));
    return querySnapshot.docs.map(doc => doc.data() as Pegawai);
  } catch (error) {
    console.error("Gagal membaca data pegawai dari Firestore", error);
    return [];
  }
};

export const savePegawaiData = async (pegawaiList: Pegawai[]): Promise<void> => {
  try {
    const batch = writeBatch(db);
    
    // Get existing to delete ones that are removed
    const existingDocs = await getDocs(collection(db, PEGAWAI_COLLECTION));
    const newIds = pegawaiList.map(p => p.id);
    
    existingDocs.forEach(d => {
      if (!newIds.includes(d.id)) {
        batch.delete(d.ref);
      }
    });

    pegawaiList.forEach(pegawai => {
      const docRef = doc(db, PEGAWAI_COLLECTION, pegawai.id);
      batch.set(docRef, pegawai);
    });

    await batch.commit();
  } catch (error) {
    console.error("Gagal menyimpan data pegawai ke Firestore", error);
    throw error;
  }
};

// --- SURAT KEPUTUSAN (SK) ---
export const getSKData = async (): Promise<SuratKeputusan[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, SK_COLLECTION));
    return querySnapshot.docs.map(doc => doc.data() as SuratKeputusan);
  } catch (error) {
    console.error("Gagal membaca data SK", error);
    return [];
  }
};

export const saveSKData = async (data: SuratKeputusan[]): Promise<void> => {
  try {
    const batch = writeBatch(db);
    const existingDocs = await getDocs(collection(db, SK_COLLECTION));
    const newIds = data.map(d => d.id);
    
    existingDocs.forEach(d => {
      if (!newIds.includes(d.id)) {
        batch.delete(d.ref);
      }
    });

    data.forEach(item => {
      const docRef = doc(db, SK_COLLECTION, item.id);
      batch.set(docRef, item);
    });

    await batch.commit();
  } catch (error) {
    console.error("Gagal menyimpan data SK", error);
    throw error;
  }
};

// --- KENAIKAN GAJI BERKALA (KGB) ---
export const getKGBData = async (): Promise<KenaikanGajiBerkala[]> => {
  try {
    const querySnapshot = await getDocs(collection(db, KGB_COLLECTION));
    return querySnapshot.docs.map(doc => doc.data() as KenaikanGajiBerkala);
  } catch (error) {
    console.error("Gagal membaca data KGB", error);
    return [];
  }
};

export const saveKGBData = async (data: KenaikanGajiBerkala[]): Promise<void> => {
  try {
    const batch = writeBatch(db);
    const existingDocs = await getDocs(collection(db, KGB_COLLECTION));
    const newIds = data.map(d => d.id);
    
    existingDocs.forEach(d => {
      if (!newIds.includes(d.id)) {
        batch.delete(d.ref);
      }
    });

    data.forEach(item => {
      const docRef = doc(db, KGB_COLLECTION, item.id);
      batch.set(docRef, item);
    });

    await batch.commit();
  } catch (error) {
    console.error("Gagal menyimpan data KGB", error);
    throw error;
  }
};

// --- TEMPLATES (DOCX Base64) ---
export const saveTemplate = async (type: 'SK' | 'KGB', base64Content: string): Promise<void> => {
  try {
    await setDoc(doc(db, TEMPLATE_COLLECTION, type), { type, base64Content });
  } catch (error) {
    console.error("Gagal menyimpan template", error);
    throw error;
  }
};

export const getTemplate = async (type: 'SK' | 'KGB'): Promise<string | null> => {
  try {
    const querySnapshot = await getDocs(collection(db, TEMPLATE_COLLECTION));
    const doc = querySnapshot.docs.find(d => d.id === type);
    return doc ? doc.data().base64Content : null;
  } catch (error) {
    return null;
  }
};

export const removeTemplate = async (type: 'SK' | 'KGB'): Promise<void> => {
  try {
    await deleteDoc(doc(db, TEMPLATE_COLLECTION, type));
  } catch (error) {
    console.error("Gagal menghapus template", error);
  }
};
