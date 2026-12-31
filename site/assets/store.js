// What owners have published, read without logging in. A lot is keyed by its street
// address, as in the HOA portal. All writing happens in the portal (my-house.html).
import { OWNER_CONTENT, firebaseConfig } from "./config.js";

export async function ownerContent(lot) {
  if (!OWNER_CONTENT) return { photos: [], reviews: [] };
  const base = "https://www.gstatic.com/firebasejs/13.4.0/firebase-";
  const [{ initializeApp }, fs] = await Promise.all(["app", "firestore"].map((m) => import(`${base}${m}.js`)));
  // A named app, so this never shares state with the portal's.
  const db = fs.getFirestore(initializeApp(firebaseConfig, "public-site"));
  const list = async (kind) => (await fs.getDocs(fs.collection(db, "houses", lot, kind))).docs.map((d) => d.data());
  const [photos, reviews] = await Promise.all([list("photos"), list("reviews")]);
  return { photos: photos.sort((a, b) => a.createdAt - b.createdAt), reviews };
}
