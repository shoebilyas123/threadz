import {
  FEATURE_EDITOR_BODY,
  FEATURE_EDITOR_HEADING,
  FEATURE_WORKSPACE_BODY,
  FEATURE_WORKSPACE_HEADING,
} from '../constants/copy';
import { SECTION_IDS } from '../constants/sections';
import { CtaSection } from '../components/organisms/cta-section';
import { FeatureSection } from '../components/organisms/feature-section';
import { Hero } from '../components/organisms/hero';
import { LandingNavbar } from '../components/organisms/landing-navbar';
import { MockEditorDemo } from '../components/organisms/mock-editor-demo';
import { MockFrame } from '../components/organisms/mock-frame';
import { MockWorkspace } from '../components/organisms/mock-workspace';
import { LandingFooter } from '../components/molecules/landing-footer';

export default function LandingPage() {
  return (
    <div className="bg-background min-h-dvh">
      <LandingNavbar />
      <main>
        <Hero />

        <FeatureSection
          id={SECTION_IDS.workspace}
          heading={FEATURE_WORKSPACE_HEADING}
          body={FEATURE_WORKSPACE_BODY}
        >
          <MockFrame modeLabel="Auto" wordCount={482} unitsLeft={27}>
            <MockWorkspace />
          </MockFrame>
        </FeatureSection>

        <FeatureSection
          id={SECTION_IDS.editor}
          heading={FEATURE_EDITOR_HEADING}
          body={FEATURE_EDITOR_BODY}
        >
          <MockFrame modeLabel="Manual" wordCount={128} unitsLeft={27}>
            <MockEditorDemo />
          </MockFrame>
        </FeatureSection>

        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
