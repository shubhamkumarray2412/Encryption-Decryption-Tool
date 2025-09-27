import React, { useState } from 'react';
import { Unlock, Upload, Shield, AlertCircle, Zap } from 'lucide-react';

interface DecryptionPanelProps {
  encryptionKey: CryptoKey | null;
  isProcessing: boolean;
  onDecrypt: (encryptedData: any, key: CryptoKey) => Promise<void>;
  onShowMessage: (type: 'success' | 'error' | 'info', text: string) => void;
}

interface EncryptedFileData {
  name: string;
  data: number[];
  iv: number[];
  timestamp: number;
}

const DecryptionPanel: React.FC<DecryptionPanelProps> = ({
  encryptionKey,
  isProcessing,
  onDecrypt,
  onShowMessage
}) => {
  const [encryptedFileData, setEncryptedFileData] = useState<EncryptedFileData | null>(null);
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

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string) as EncryptedFileData;
        if (!data.name || !data.data || !data.iv) {
          throw new Error('Invalid encrypted file format');
        }
        setEncryptedFileData(data);
        onShowMessage('success', `Loaded encrypted file: ${data.name}`);
      } catch (error) {
        onShowMessage('error', 'Invalid encrypted file format. Please select a valid .encrypted file.');
      }
    };
    reader.readAsText(file);
  };

  const handleDecrypt = async () => {
    if (!encryptedFileData) {
      onShowMessage('error', 'Please select an encrypted file first');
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
        onShowMessage('error', 'Failed to generate decryption key from password');
        return;
      }
    }

    if (!keyToUse) {
      onShowMessage('error', 'Please provide a decryption key');
      return;
    }

    const processedData = {
      name: encryptedFileData.name,
      data: new Uint8Array(encryptedFileData.data).buffer,
      iv: new Uint8Array(encryptedFileData.iv),
      timestamp: encryptedFileData.timestamp
    };

    await onDecrypt(processedData, keyToUse);
  };

  const canDecrypt = encryptedFileData && (encryptionKey || (useCustomPassword && customPassword.length >= 8));

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
        <Unlock className="w-6 h-6 mr-3 text-green-400" />
        File Decryption
      </h2>

      {/* Decryption Status */}
      <div className="grid md:grid-cols-3 gap-4 mb-8">
        <div className={`p-4 rounded-lg border ${
          encryptedFileData 
            ? 'bg-green-600/20 border-green-600/30 text-green-300' 
            : 'bg-slate-700/50 border-slate-600 text-slate-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm">Encrypted File</span>
            {encryptedFileData && <Shield className="w-4 h-4" />}
          </div>
          <p className="font-medium mt-1">{encryptedFileData ? 'Loaded' : 'Required'}</p>
        </div>

        <div className={`p-4 rounded-lg border ${
          encryptionKey || (useCustomPassword && customPassword.length >= 8)
            ? 'bg-green-600/20 border-green-600/30 text-green-300' 
            : 'bg-slate-700/50 border-slate-600 text-slate-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm">Decryption Key</span>
            {(encryptionKey || (useCustomPassword && customPassword.length >= 8)) && <Shield className="w-4 h-4" />}
          </div>
          <p className="font-medium mt-1">
            {encryptionKey || (useCustomPassword && customPassword.length >= 8) ? 'Ready' : 'Required'}
          </p>
        </div>

        <div className={`p-4 rounded-lg border ${
          canDecrypt 
            ? 'bg-blue-600/20 border-blue-600/30 text-blue-300' 
            : 'bg-slate-700/50 border-slate-600 text-slate-400'
        }`}>
          <div className="flex items-center justify-between">
            <span className="text-sm">Status</span>
            {canDecrypt && <Zap className="w-4 h-4" />}
          </div>
          <p className="font-medium mt-1">{canDecrypt ? 'Ready to Decrypt' : 'Not Ready'}</p>
        </div>
      </div>

      {/* File Upload */}
      <div className="space-y-6">
        <div>
          <label className="block text-lg font-medium text-white mb-3">
            Select Encrypted File
          </label>
          <div className="relative">
            <input
              type="file"
              accept=".encrypted,application/json"
              onChange={handleFileUpload}
              disabled={isProcessing}
              className="block w-full text-sm text-slate-300 file:mr-4 file:py-3 file:px-4 file:rounded-lg file:border-0 file:bg-blue-600 file:text-white file:cursor-pointer hover:file:bg-blue-700 file:transition-colors file:duration-200 bg-slate-700 border border-slate-600 rounded-lg cursor-pointer"
            />
          </div>
          <p className="text-xs text-slate-400 mt-2">
            Select a .encrypted file previously exported from SecureVault
          </p>
        </div>

        {/* File Info */}
        {encryptedFileData && (
          <div className="bg-slate-700 rounded-lg p-4">
            <h3 className="text-sm font-medium text-slate-300 mb-2">Encrypted File Information</h3>
            <div className="space-y-1 text-sm text-slate-400">
              <p><span className="text-slate-300">Original Name:</span> {encryptedFileData.name}</p>
              <p><span className="text-slate-300">Encrypted Size:</span> {(encryptedFileData.data.length / 1024).toFixed(2)} KB</p>
              <p><span className="text-slate-300">Encrypted On:</span> {new Date(encryptedFileData.timestamp).toLocaleString()}</p>
            </div>
          </div>
        )}

        {/* Password Option */}
        <div className="flex items-center space-x-3">
          <input
            type="checkbox"
            id="useCustomPasswordDecrypt"
            checked={useCustomPassword}
            onChange={(e) => setUseCustomPassword(e.target.checked)}
            className="w-4 h-4 text-blue-600 bg-slate-700 border-slate-600 rounded focus:ring-blue-500"
            disabled={isProcessing}
          />
          <label htmlFor="useCustomPasswordDecrypt" className="text-slate-300 cursor-pointer">
            Use password for decryption
          </label>
        </div>

        {useCustomPassword && (
          <div className="space-y-2">
            <label className="block text-sm text-slate-300">Decryption Password</label>
            <input
              type="password"
              value={customPassword}
              onChange={(e) => setCustomPassword(e.target.value)}
              className="w-full px-4 py-3 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              placeholder="Enter the password used for encryption..."
              disabled={isProcessing}
              minLength={8}
            />
          </div>
        )}

        {/* Security Warning */}
        <div className="bg-blue-600/20 border border-blue-600/30 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <AlertCircle className="w-5 h-5 text-blue-400 mt-0.5 flex-shrink-0" />
            <div className="text-sm text-blue-200">
              <p className="font-medium mb-1">Decryption Process</p>
              <p>
                The decryption process will validate the file integrity and restore the original file. 
                If the wrong key is used, the operation will fail with an authentication error.
              </p>
            </div>
          </div>
        </div>

        {/* Decrypt Button */}
        <button
          onClick={handleDecrypt}
          disabled={!canDecrypt || isProcessing}
          className={`w-full py-4 px-6 rounded-lg font-semibold text-white transition-all duration-200 ${
            canDecrypt && !isProcessing
              ? 'bg-gradient-to-r from-green-600 to-teal-600 hover:from-green-700 hover:to-teal-700 shadow-lg hover:shadow-xl'
              : 'bg-slate-700 cursor-not-allowed opacity-50'
          }`}
        >
          {isProcessing ? (
            <div className="flex items-center justify-center space-x-2">
              <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              <span>Decrypting File...</span>
            </div>
          ) : (
            <div className="flex items-center justify-center space-x-2">
              <Unlock className="w-5 h-5" />
              <span>Decrypt and Download File</span>
            </div>
          )}
        </button>
      </div>
    </div>
  );
};

export default DecryptionPanel;