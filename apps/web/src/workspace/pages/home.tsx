import { AllFiles } from '../components/organisms/all-files';
import { RecentlyUsed } from '../components/organisms/recently-used';

export default function WorkspaceHomePage() {
  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <RecentlyUsed />
      <AllFiles folderId={null} />
    </div>
  );
}
