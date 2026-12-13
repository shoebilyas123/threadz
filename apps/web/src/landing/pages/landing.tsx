import {
  FEATURE_EDITOR_BODY,
  FEATURE_EDITOR_HEADING,
  FEATURE_OPEN_SOURCE_BODY,
  FEATURE_OPEN_SOURCE_HEADING,
  FEATURE_WORKSPACE_BODY,
  FEATURE_WORKSPACE_HEADING,
  OPEN_SOURCE_POINTS,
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
import { OpenSourcePoints } from '../components/molecules/open-source-points';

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
          <MockFrame modeLabel="Auto" wordCount={482}>
            <MockWorkspace />
          </MockFrame>
        </FeatureSection>

        <FeatureSection
          id={SECTION_IDS.editor}
          heading={FEATURE_EDITOR_HEADING}
          body={FEATURE_EDITOR_BODY}
        >
          <MockFrame modeLabel="Manual" wordCount={128}>
            <MockEditorDemo />
          </MockFrame>
        </FeatureSection>

        <FeatureSection
          id={SECTION_IDS.openSource}
          heading={FEATURE_OPEN_SOURCE_HEADING}
          body={FEATURE_OPEN_SOURCE_BODY}
        >
          <OpenSourcePoints points={OPEN_SOURCE_POINTS} />
        </FeatureSection>

        <CtaSection />
      </main>
      <LandingFooter />
    </div>
  );
}
