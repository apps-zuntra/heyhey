import { Employee, CompanySettings } from '../../types';
import { SignatureBannerEditorModal } from './creation/SignatureBannerEditorModal';
export function EmailSignatureModal({isOpen, onClose, employee, company}: {isOpen: boolean; onClose: () => void; employee: Employee | null; company: CompanySettings}) {
  if (!employee) return null;
  return <SignatureBannerEditorModal key={employee.id} isOpen={isOpen} onClose={onClose} employees={[employee]} company={company} />;
}
