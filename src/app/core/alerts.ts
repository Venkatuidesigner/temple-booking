import { Injectable, inject } from '@angular/core';
import { I18n } from './i18n';

/** Success messages and yes/no questions, shown with SweetAlert. The library is only downloaded when first needed. */
@Injectable({ providedIn: 'root' })
export class Alerts {
  private i18n = inject(I18n);

  async success(title: string, text = '') {
    const { default: Swal } = await import('sweetalert2');
    // Let the calling screen close its own dialog first.
    await new Promise((done) => setTimeout(done));
    // A dialog that stays open covers the page, so the alert has to be drawn inside it.
    const openDialog = document.querySelector<HTMLDialogElement>('dialog[open]');
    void Swal.fire({
      icon: 'success',
      titleText: title, // titleText and text are never read as HTML; names come from visitors
      text,
      target: openDialog ?? document.body,
      confirmButtonText: this.i18n.t('okay'),
      timer: 2500,
      timerProgressBar: true,
      heightAuto: false,
      buttonsStyling: false,
      customClass: { confirmButton: 'btn btn-primary' },
    });
  }

  /** Asks before something is switched off. Cancel has the focus, so Enter alone changes nothing. */
  async confirm(question: string, action: string, text = ''): Promise<boolean> {
    const { default: Swal } = await import('sweetalert2');
    const answer = await Swal.fire({
      icon: 'warning',
      titleText: question,
      text,
      confirmButtonText: action,
      cancelButtonText: this.i18n.t('cancel'),
      showCancelButton: true,
      focusCancel: true,
      heightAuto: false,
      buttonsStyling: false,
      customClass: { confirmButton: 'btn btn-primary', cancelButton: 'btn line' },
    });
    return answer.isConfirmed;
  }
}
