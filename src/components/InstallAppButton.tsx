import * as Dialog from '@radix-ui/react-dialog';
import { Download, Smartphone, X } from 'lucide-react';
import { useSyncExternalStore } from 'react';
import {
  canPromptInstall,
  getInstallDevice,
  isInstalledApp,
  promptInstall,
  subscribeInstallPrompt,
  type InstallDevice,
} from '@/lib/install-app';
import { localized } from '@/lib/language';
import './feedback-dialog.css';
import './install-app.css';

interface Guide {
  device: InstallDevice;
  title: string;
  steps: string[];
  note?: string;
}

const guides = (): Guide[] => [
  {
    device: 'ios',
    title: localized('No iPhone ou iPad (Safari)', 'On iPhone or iPad (Safari)'),
    steps: [
      localized(
        'Toque em Compartilhar, o quadrado com a seta para cima. Se ele não aparecer, toque antes nos três pontinhos (•••).',
        'Tap Share, the square with an arrow pointing up. If you don’t see it, tap the three dots (•••) first.',
      ),
      localized(
        'Role a lista e toque em “Adicionar à Tela de Início”.',
        'Scroll down the list and tap “Add to Home Screen”.',
      ),
      localized('Toque em “Adicionar”.', 'Tap “Add”.'),
    ],
    note: localized(
      'O app não mostra os times e o progresso que você já salvou no Safari. Para continuar com eles, desligue “Abrir como app web” antes de adicionar (iOS 26 ou mais novo): o ícone é o mesmo, mas abre no Safari.',
      'The app doesn’t show the teams and progress you already saved in Safari. To keep using them, turn off “Open as Web App” before adding (iOS 26 or later): the icon is the same, but it opens in Safari.',
    ),
  },
  {
    device: 'android',
    title: localized('No Android (Chrome)', 'On Android (Chrome)'),
    steps: [
      localized(
        'Toque nos três pontinhos, no canto de cima.',
        'Tap the three dots in the top corner.',
      ),
      localized(
        'Toque em “Adicionar à tela inicial” ou “Instalar”.',
        'Tap “Add to Home screen” or “Install”.',
      ),
      localized('Confirme.', 'Confirm.'),
    ],
  },
  {
    device: 'desktop',
    title: localized('No computador (Chrome ou Edge)', 'On a computer (Chrome or Edge)'),
    steps: [
      localized(
        'Clique no ícone de instalar, no fim da barra de endereço, e confirme.',
        'Click the install icon at the end of the address bar and confirm.',
      ),
    ],
  },
];

/** "Usar como app": explains how to put the site on the home screen. Hidden once it is there. */
export function InstallAppButton() {
  const canPrompt = useSyncExternalStore(subscribeInstallPrompt, canPromptInstall, () => false);
  if (isInstalledApp()) return null;
  const device = getInstallDevice();
  const ordered = guides().sort(
    (a, b) => Number(b.device === device) - Number(a.device === device),
  );

  return (
    <Dialog.Root>
      <Dialog.Trigger type="button" className="install-app-button">
        <Smartphone aria-hidden="true" />
        {localized('Usar como app', 'Use as an app')}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="feedback-overlay" />
        <Dialog.Content className="feedback-dialog">
          <div className="install-app-heading">
            <img src="/icons/icon-192.png" alt="" width={56} height={56} />
            <Dialog.Title className="feedback-title">
              {localized('AdibDex na tela de início', 'AdibDex on your home screen')}
            </Dialog.Title>
          </div>
          <Dialog.Description className="feedback-description">
            {localized(
              'A Pokébola fica junto dos seus apps e abre a AdibDex em tela cheia. Não precisa de loja nem de cadastro.',
              'The Poké Ball sits next to your apps and opens AdibDex full screen. No app store or account needed.',
            )}
          </Dialog.Description>
          {canPrompt && (
            <button
              type="button"
              className="feedback-button install-app-now"
              onClick={() => void promptInstall()}
            >
              <Download aria-hidden="true" />
              {localized('Adicionar agora', 'Add now')}
            </button>
          )}
          {ordered.map(({ device: id, title, steps, note }) => (
            <section key={id} className="install-app-guide">
              <h3>{title}</h3>
              <ol>
                {steps.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
              {note && <p>{note}</p>}
            </section>
          ))}
          <Dialog.Close className="feedback-close">
            <X aria-hidden="true" />
            <span className="sr-only">{localized('Fechar', 'Close')}</span>
          </Dialog.Close>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
