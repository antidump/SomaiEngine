export interface QuickAction {
  id: string;
  label: string;
  icon: string;
  prompt: string;
}

export const QUICK_ACTIONS: QuickAction[] = [
  {
    id: 'balance',
    label: 'Check Wallet Balance',
    icon: 'fas fa-wallet',
    prompt: 'How do I check my wallet balance on Somnia testnet?'
  },
  {
    id: 'network',
    label: 'Network Status',
    icon: 'fas fa-network-wired',
    prompt: 'What is the current status of the Somnia network?'
  },
  {
    id: 'faucet',
    label: 'Request Testnet Tokens',
    icon: 'fas fa-faucet-drip',
    prompt: 'How do I get testnet tokens from the Somnia faucet?'
  },
  {
    id: 'docs',
    label: 'Documentation Help',
    icon: 'fas fa-book',
    prompt: 'Where can I find the Somnia documentation?'
  }
];

export interface ChatSettings {
  mode: 'auto' | 'concept' | 'code' | 'casual' | 'premium';
  darkMode: boolean;
  autoScroll: boolean;
}
