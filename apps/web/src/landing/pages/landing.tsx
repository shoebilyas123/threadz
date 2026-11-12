import {
  FEATURE_EDITOR_BODY,
  FEATURE_EDITOR_HEADING,
  FEATURE_REVIEW_BODY,
  FEATURE_REVIEW_HEADING,
  FEATURE_WORKSPACE_BODY,
  FEATURE_WORKSPACE_HEADING,
} from '../constants/copy';
import { ComingSoonBanner } from '../components/organisms/coming-soon-banner';
import { FeatureSection } from '../components/organisms/feature-section';
import { Hero } from '../components/organisms/hero';
import { MockEditorDemo } from '../components/organisms/mock-editor-demo';
import { MockFrame } from '../components/organisms/mock-frame';
import { MockReview } from '../components/organisms/mock-review';
import { MockWorkspace } from '../components/organisms/mock-workspace';
import { Link } from 'react-router';

export default function LandingPage() {
  return (
    <main className="bg-background min-h-dvh">
      <Hero />

      <FeatureSection heading={FEATURE_WORKSPACE_HEADING} body={FEATURE_WORKSPACE_BODY}>
        <MockFrame modeLabel="Auto" wordCount={482} unitsLeft={27}>
          <MockWorkspace />
        </MockFrame>
      </FeatureSection>

      <FeatureSection heading={FEATURE_EDITOR_HEADING} body={FEATURE_EDITOR_BODY}>
        <MockFrame modeLabel="Manual" wordCount={128} unitsLeft={27}>
          <MockEditorDemo />
        </MockFrame>
      </FeatureSection>

      <FeatureSection heading={FEATURE_REVIEW_HEADING} body={FEATURE_REVIEW_BODY}>
        <MockFrame modeLabel="Auto" wordCount={154} unitsLeft={26}>
          <MockReview />
        </MockFrame>
      </FeatureSection>

      <ComingSoonBanner />

      <footer className="pb-10 text-center">
        <Link
          to="/contact"
          className="text-muted-foreground hover:text-foreground text-sm underline"
        >
          Contact us
        </Link>
      </footer>
    </main>
  );
}
