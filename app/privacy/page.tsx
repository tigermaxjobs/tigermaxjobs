import { pageMeta } from '@/lib/seo';

export const metadata = pageMeta({ title: 'Privacy notice — Tigermax Jobs', description: 'How Tigermax Jobs collects, uses and protects your CV and contact details under the Cyber and Data Protection Act.', path: '/privacy' });

export default function Privacy() {
  return (
    <div className="card">
      <h1>Privacy notice</h1>
      <p>Tigermax Jobs (Harare) collects the CV and contact details you give us so that we can match you to jobs and apply for jobs on your behalf.</p>
      <ul>
        <li>We share your CV and cover letter only with employers you are applying to, through this site or by email from your personal Tigermax application address.</li>
        <li>Replies to that address are forwarded to your own email. We keep the date, sender and subject of messages, not their content.</li>
        <li>Joining, uploading your CV and being matched to jobs is free. Verified online and offshore placements carry a non-refundable US$240 registration fee, and additional agency fees may apply. You can switch off automatic applications or ask us to delete your data at any time by emailing the office.</li>
        <li>Your CV is stored in a private, access-controlled store and is not published on the site.</li>
      </ul>
      <h2>Career Intelligence tests</h2>
      <ul>
        <li>We ask for your consent before your first test. Your answers and detailed scores are visible only to you and Tigermax staff.</li>
        <li>Employers see only what you choose to share: a certificate listing the tests you completed and those pending (no scores), or your progress if you redeem a code from that employer and tick the sharing box.</li>
        <li>If you opt in, band-level results (not your answers) help us match you to jobs. Test results are never the only basis for rejecting anyone, and a person reviews every placement decision.</li>
        <li>You can ask for any result to be explained or reviewed by a person, and for your results to be deleted, by contacting the office. Anonymous, combined statistics from all sittings are used to check that the tests are reliable and fair.</li>
        <li>Test fees are per timed sitting. A sitting that runs out of time is not scored, and a new sitting is charged at the same price. Certificates cost US$1 per download.</li>
      </ul>
      <h2>Online workshops</h2>
      <p>If you register while signed in, your course progress is saved to your account. Otherwise it is saved against your private registration link.</p>
      <p className="muted">This notice is issued under the Cyber and Data Protection Act [Chapter 12:07]. Questions or requests: admin@tigermaxjobs.com or +263 77 133 1008.</p>
    </div>
  );
}
