import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Badge, Button, Card, Modal, Select, Toast } from '../components';
import { DOCUMENT_TYPES, SECURITY_COUNTRIES } from '../data/mockSecurity';

export function SecurityCheckPage() {
  const [faceScanDone, setFaceScanDone] = useState(false);
  const [documentDone, setDocumentDone] = useState(false);
  const [faceModalOpen, setFaceModalOpen] = useState(false);
  const [docModalOpen, setDocModalOpen] = useState(false);
  const [country, setCountry] = useState('US');
  const [docType, setDocType] = useState('passport');

  const bothDone = faceScanDone && documentDone;
  const overallLabel = bothDone
    ? 'Verified'
    : faceScanDone || documentDone
      ? 'In Progress'
      : 'Not Started';

  return (
    <div className="min-h-screen bg-canvas px-4 py-6 text-ink sm:px-6 lg:px-10">
      <header className="mx-auto flex w-full max-w-4xl items-center justify-between pb-6">
        <Link
          to="/login"
          className="text-xl font-bold tracking-tight text-midnight-indigo focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          DATE²
        </Link>
        <Link
          to="/design-system"
          className="text-xs font-bold text-deep-indigo hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-bright-indigo"
        >
          Design System
        </Link>
      </header>

      <main className="mx-auto w-full max-w-4xl space-y-6">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-wider text-deep-indigo">
            Identity Verification
          </p>
          <h1 className="text-2xl font-bold text-midnight-indigo sm:text-3xl">
            Security Check
          </h1>
          <p className="text-sm text-slate">
            Complete both steps to verify your identity on DATE².
          </p>
        </div>

        {bothDone && (
          <Toast
            variant="highlight"
            message="Security Check complete! You are ready for Personal Info."
          />
        )}

        <Card variant="surface" className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold text-slate">Current Security Check Status</p>
            <p className="mt-0.5 text-sm font-bold text-midnight-indigo">
              {bothDone
                ? 'Both verification steps are complete.'
                : 'Complete Face Scan and Document Verification below.'}
            </p>
          </div>
          <Badge variant={bothDone ? 'aqua' : 'default'}>{overallLabel}</Badge>
        </Card>

        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          <Card className="flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender-mist text-deep-indigo">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M12 12a4 4 0 100-8 4 4 0 000 8zM4 20a8 8 0 0116 0" />
                  </svg>
                </span>
                <Badge variant={faceScanDone ? 'aqua' : 'default'}>
                  {faceScanDone ? 'Verified' : 'Pending'}
                </Badge>
              </div>
              <h2 className="text-lg font-bold text-midnight-indigo">
                1. Face Scan
              </h2>
              <p className="text-sm text-slate">
                Quick liveness check to confirm your profile photos match you.
              </p>
            </div>

            <Button
              variant={faceScanDone ? 'secondary' : 'primary'}
              fullWidth
              onClick={() => setFaceModalOpen(true)}
            >
              {faceScanDone ? 'Review Face Scan' : 'Start Face Scan'}
            </Button>
          </Card>

          <Card className="flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-lavender-mist text-deep-indigo">
                  <svg className="h-5 w-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M7 4h10a2 2 0 012 2v12a2 2 0 01-2 2H7a2 2 0 01-2-2V6a2 2 0 012-2zm2 5h6m-6 4h6m-6 4h4" />
                  </svg>
                </span>
                <Badge variant={documentDone ? 'aqua' : 'default'}>
                  {documentDone ? 'Verified' : 'Pending'}
                </Badge>
              </div>
              <h2 className="text-lg font-bold text-midnight-indigo">
                2. Document Verification
              </h2>
              <p className="text-sm text-slate">
                Select your issuing country and document type to verify your ID.
              </p>
            </div>

            <Button
              variant={documentDone ? 'secondary' : 'primary'}
              fullWidth
              onClick={() => setDocModalOpen(true)}
            >
              {documentDone ? 'Review Document' : 'Verify Document'}
            </Button>
          </Card>
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
          <Link to="/login">
            <Button variant="ghost">Back to Log in</Button>
          </Link>
          <Link to="/onboarding/personal-info">
            <Button variant="primary" disabled={!bothDone}>
              Continue to Personal Info
            </Button>
          </Link>
        </div>
      </main>

      <Modal
        isOpen={faceModalOpen}
        onClose={() => setFaceModalOpen(false)}
        title="Face Scan Preview"
        footer={
          <>
            <Button variant="ghost" onClick={() => setFaceModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setFaceScanDone(true);
                setFaceModalOpen(false);
              }}
            >
              Complete Face Scan
            </Button>
          </>
        }
      >
        <div className="space-y-3">
          <div className="flex h-40 items-center justify-center rounded-xl border border-border bg-surface text-sm font-bold text-deep-indigo">
            Camera Liveness Frame (UI Preview)
          </div>
          <p className="text-sm text-slate">
            Center your face inside the frame in good lighting. No biometric data is uploaded in this frontend preview.
          </p>
        </div>
      </Modal>

      <Modal
        isOpen={docModalOpen}
        onClose={() => setDocModalOpen(false)}
        title="Document Verification Preview"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDocModalOpen(false)}>
              Cancel
            </Button>
            <Button
              variant="primary"
              onClick={() => {
                setDocumentDone(true);
                setDocModalOpen(false);
              }}
            >
              Submit Document
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Issuing Country"
            value={country}
            onChange={(e) => setCountry(e.target.value)}
            options={SECURITY_COUNTRIES}
          />
          <Select
            label="Document Type"
            value={docType}
            onChange={(e) => setDocType(e.target.value)}
            options={DOCUMENT_TYPES}
          />
        </div>
      </Modal>
    </div>
  );
}
