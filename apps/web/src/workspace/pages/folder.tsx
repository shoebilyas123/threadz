import { useParams } from 'react-router';
import { AllFiles } from '../components/organisms/all-files';

export default function WorkspaceFolderPage() {
  const { folderId } = useParams<{ folderId: string }>();
  if (!folderId) return null;

  return (
    <div className="mx-auto w-full max-w-5xl space-y-8 px-4 py-8 sm:px-6">
      <AllFiles folderId={folderId} />
    </div>
  );
}
