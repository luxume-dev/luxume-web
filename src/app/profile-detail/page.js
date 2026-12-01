import { permanentRedirect } from 'next/navigation';

// Old static demo page. Profile pages now live at /brands/<brand>/<profile>
// with content from the dashboard, so this address goes to the brands list.
export default function ProfileDetailPage() {
  permanentRedirect('/brands');
}
