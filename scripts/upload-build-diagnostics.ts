import { capturedWorkflow } from './captured-workflow.ts';
import { diagnosticOutcomesSchema } from '@platform/schema';
import {
  collectBuildDiagnostics,
  DiagnosticStorageError,
  storeBuildDiagnostics,
} from './private-diagnostics.ts';

let stage = 'workflow-context';
try {
  const { capture, run } = await capturedWorkflow();
  stage = 'collection';
  const report = await collectBuildDiagnostics(
    {
      capture,
      run,
      outcomes: diagnosticOutcomesSchema.parse({
        retrieval: process.env.DIAGNOSTIC_RETRIEVAL,
        build: process.env.DIAGNOSTIC_BUILD,
        package: process.env.DIAGNOSTIC_PACKAGE,
        upload: process.env.DIAGNOSTIC_UPLOAD,
      }),
    },
    'artifacts/captured-logs',
  );
  stage = 'storage-setup';
  await storeBuildDiagnostics(process.env, report);
  console.log('Private build report stored and verified.');
} catch (error) {
  // Actions can mark a continue-on-error step successful after a nonzero exit.
  // Make the failure visible without including private data in the annotation.
  const code = error instanceof DiagnosticStorageError ? error.code : stage;
  console.error(`::warning::Private build report unavailable [${code}].`);
  process.exitCode = 1;
}
