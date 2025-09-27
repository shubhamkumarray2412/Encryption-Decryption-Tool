import React, { useState } from 'react';
import { Lock, Shield, AlertTriangle, Zap } from 'lucide-react';

interface EncryptionPanelProps {
  selectedFile: File | null;
  encryptionKey: CryptoKey | null;
  isProcessing: boolean;
  onEncrypt: (file: File, key: CryptoKey) => Promise<void>;
  onShowMessage: (type: 'success' | 'error' | 'info', text: string) => void;
}

const EncryptionPanel: React.FC<EncryptionPanelProps> = ({
  selectedFile,
  encryptionKey,
  isProcessing,
  onEncrypt,
  onShowMessage
}) => {
  const [useCustomPassword, setUseCustomPassword] = useState(false);
  const [customPassword, setCustomPassword] = useState('');

  const generateKeyFromPassword = async (password: string): Promise<CryptoKey> => {
    const encoder = new TextEncoder();
    const keyMaterial = await crypto.subtle.importKey(
      'raw',
      encoder.encode(password),
      'PBKDF2',
      false,
      ['deriveBits', 'deriveKey']
    );

    return await crypto.subtle.deriveKey(
      {
        name: 'PBKDF2',
        salt: encoder.encode('SecureVault-Salt-2024'),
        iterations: 100000,
        hash: 'SHA-256'
      },
      keyMaterial,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
  };

  const handleEncrypt = async () => {
    if (!selectedFile) {
      onShowMessage('error', 'Please select a file to encrypt');
      return;
    }

    let keyToUse = encryptionKey;

    if (useCustomPassword) {
      if (!customPassword || customPassword.length < 8) {
        onShowMessage('error', 'Password must be at least 8 characters long');
        return;
      }
      try {
        keyToUse = await generateKeyFromPassword(customPassword);
      } catch (error) {
        onShowMessage('error', 'Failed to generate encryption key from password');
        return;
      }
    }

    if (!keyToUse) {
      onShowMessage('error', 'Please generate an encryption key first');
      return;
    }

    await onEncrypt(selectedFile, keyToUse);
  };

  const canEncrypt = selectedFile && (encryptionKey || (useCustomPassword && customPassword.length >= 8));

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
        <Lock className="w-6 h-6 mr-3 text-orange-400" />
        File Encryption
      </h2>

      {/* Encryption Status */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className={`p-4 rounded-lg border ${
          selectedFile 
            ? 'bg-green-600/20 border-green-600/30 text-green-300' 
            : 'bg-slate-700/50 border-slate-600 text-slate-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm">File Selected</span>
            {selectedFile && <Shield className="w-4 h-4" />}
          </div>
          <p className="font-medium mt-1">{selectedFile ? 'Ready' : 'Pending'}</p>
        </div>

        <div className={`p-4 rounded-lg border ${
          encryptionKey || (useCustomPassword && customPassword.length >= 8)
            ? 'bg-green-600/20 border-green-600/30 text-green-300' 
            : 'bg-slate-700/50 border-slate-600 text-slate-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm">Encryption Key</span>
            {(encryptionKey || (useCustomPassword && customPassword.length >= 8)) && <Shield className="w-4 h-4" />}
          </div>
          <p className="font-medium mt-1">
            {encryptionKey || (useCustomPassword && customPassword.length >= 8) ? 'Ready' : 'Required'}
          </p>
        </div>

        <div className={`p-4 rounded-lg border ${
          canEncrypt 
            ? 'bg-blue-600/20 border-blue-600/30 text-blue-300' 
            : 'bg-slate-700/50 border-slate-600 text-slate-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm">Status</span>
            {canEncrypt && <Zap className="w-4 h-4" />}
          </div>
          <p className="font-medium mt-1">{canEncrypt ? 'Ready to Encrypt' : 'Not Ready'}</p>
        </div>
      </div>

      {/* Encryption Options */}
      <div className="space-y-6">
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="useCustomPassword"
            checked={useCustomPassword}
            onChange={(e) => setUseCustomPassword(e.target.checked)}
            className="w-4 h-4 text-blue-600 bg-slate-700 border-slate-600 rounded focus:ring-blue-500"
            disabled={isProcessing}
          />
          <label htmlFor="useCustomPassword" className="text-slate-300 cursor-pointer">
            Use custom password instead of generated key
          </label>
        </div>

        {useCustomPassword && (
          <div className="space-y-2">
            <label className="block text-sm text-slate-300">Custom Password (min. 8 characters)</label>
            <input
              type="password"
              value={customPassword}
              onChange={(e) => setCustomPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              placeholder="Enter your encryption password..."
              disabled={isProcessing}
              minLength={8}
            />
            <p className="text-xs text-slate-400">
              Password will be used to derive a 256-bit AES key using PBKDF2 with 100,000 iterations
            </p>
          </div>
        )}

        {/* Security Notice */}
        <div className="bg-amber-600/20 border border-amber-600/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-amber-200">
              <p className="font-medium mb-1">Security Notice</p>
              <p>
                Files are encrypted using AES-256-GCM algorithm with randomly generated initialization vectors. 
                Keep your encryption key safe - without it, your files cannot be recovered.
              </p>
            </div>
          </div>
        </div>

        {/* Encrypt Button */}
        <button
          onClick={handleEncrypt}
          disabled={!canEncrypt || isProcessing}
          className={`w-full py-4 px-6 rounded-lg font-semibold text-white transition-all duration-200 ${
            canEncrypt && !isProcessing
              ? 'bg-gradient-to-r from-orange-600 to-red-600 hover:from-orange-700 hover:to-red-700 shadow-lg hover:shadow-xl'
              : 'bg-slate-700 cursor-not-allowed opacity-50'
          }`}
        >
          {isProcessing ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Encrypting File...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center space-x-2">
              <Lock className="w-5 h-5" />
              <span>Encrypt File with AES-256-GCM</span>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};

export default EncryptionPanel;