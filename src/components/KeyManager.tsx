import React, { useState, useEffect } from 'react';
import { Key, Download, Upload, RefreshCw, Copy, Eye, EyeOff, Trash2 } from 'lucide-react';

interface KeyManagerProps {
  currentKey: CryptoKey | null;
  onKeyChange: (key: CryptoKey | null) => void;
  onShowMessage: (type: 'success' | 'error' | 'info', text: string) => void;
}

const KeyManager: React.FC<KeyManagerProps> = ({
  currentKey,
  onKeyChange,
  onShowMessage
}) => {
  const [keyData, setKeyData] = useState<string>('');
  const [showKey, setShowKey] = useState(false);
  const [keyName, setKeyName] = useState('');
  const [savedKeys, setSavedKeys] = useState<Array<{name: string; key: string; date: string}>>([]);

  useEffect(() => {
    loadSavedKeys();
  }, []);

  const loadSavedKeys = () => {
    const saved = localStorage.getItem('secureVaultKeys');
    if (saved) {
      try {
        setSavedKeys(JSON.parse(saved));
      } catch (error) {
        console.error('Failed to load saved keys:', error);
      }
    }
  };

  const generateNewKey = async () => {
    try {
      const key = await crypto.subtle.generateKey(
        { name: 'AES-GCM', length: 256 },
        true,
        ['encrypt', 'decrypt']
      );

      const exportedKey = await crypto.subtle.exportKey('raw', key);
      const keyHex = Array.from(new Uint8Array(exportedKey))
        .map(b => b.toString(16).padStart(2, '0'))
        .join('');

      setKeyData(keyHex);
      onKeyChange(key);
      onShowMessage('success', 'New 256-bit AES key generated successfully');
    } catch (error) {
      onShowMessage('error', 'Failed to generate encryption key');
    }
  };

  const importKey = async (keyHex: string) => {
    try {
      if (keyHex.length !== 64) {
        throw new Error('Key must be exactly 64 hexadecimal characters (256 bits)');
      }

      const keyBytes = new Uint8Array(
        keyHex.match(/.{1,2}/g)?.map(byte => parseInt(byte, 16)) || []
      );

      const key = await crypto.subtle.importKey(
        'raw',
        keyBytes,
        { name: 'AES-GCM' },
        true,
        ['encrypt', 'decrypt']
      );

      onKeyChange(key);
      onShowMessage('success', 'Encryption key imported successfully');
    } catch (error) {
      onShowMessage('error', 'Invalid key format. Please provide a 64-character hexadecimal string.');
    }
  };

  const downloadKey = () => {
    if (!keyData) {
      onShowMessage('error', 'No key available to download');
      return;
    }

    const keyInfo = {
      algorithm: 'AES-GCM-256',
      key: keyData,
      generated: new Date().toISOString(),
      application: 'SecureVault'
    };

    const blob = new Blob([JSON.stringify(keyInfo, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `securevault-key-${Date.now()}.json`;
    link.click();
    URL.revokeObjectURL(url);

    onShowMessage('info', 'Encryption key downloaded. Store it securely!');
  };

  const uploadKey = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const data = JSON.parse(event.target?.result as string);
        if (data.key && data.algorithm === 'AES-GCM-256') {
          setKeyData(data.key);
          importKey(data.key);
        } else {
          throw new Error('Invalid key file format');
        }
      } catch (error) {
        onShowMessage('error', 'Invalid key file format');
      }
    };
    reader.readAsText(file);
  };

  const saveKeyToLocal = () => {
    if (!keyData || !keyName.trim()) {
      onShowMessage('error', 'Please provide a name for the key');
      return;
    }

    const newKey = {
      name: keyName.trim(),
      key: keyData,
      date: new Date().toLocaleDateString()
    };

    const updated = [...savedKeys, newKey];
    setSavedKeys(updated);
    localStorage.setItem('secureVaultKeys', JSON.stringify(updated));
    setKeyName('');
    onShowMessage('success', 'Key saved locally');
  };

  const loadSavedKey = async (savedKey: {name: string; key: string; date: string}) => {
    setKeyData(savedKey.key);
    await importKey(savedKey.key);
  };

  const deleteSavedKey = (index: number) => {
    const updated = savedKeys.filter((_, i) => i !== index);
    setSavedKeys(updated);
    localStorage.setItem('secureVaultKeys', JSON.stringify(updated));
    onShowMessage('info', 'Key deleted from local storage');
  };

  const copyToClipboard = async () => {
    if (!keyData) return;
    
    try {
      await navigator.clipboard.writeText(keyData);
      onShowMessage('success', 'Key copied to clipboard');
    } catch (error) {
      onShowMessage('error', 'Failed to copy key to clipboard');
    }
  };

  const clearCurrentKey = () => {
    setKeyData('');
    onKeyChange(null);
    onShowMessage('info', 'Current key cleared');
  };

  return (
    <div className="bg-slate-800 rounded-xl p-6 border border-slate-700">
      <h2 className="text-2xl font-bold text-white mb-6 flex items-center">
        <Key className="w-6 h-6 mr-3 text-teal-400" />
        Key Management
      </h2>

      {/* Current Key Status */}
      <div className={`p-4 rounded-lg mb-6 border ${
        currentKey 
          ? 'bg-green-600/20 border-green-600/30' 
          : 'bg-slate-700/50 border-slate-600'
      }`}>
        <div className="flex items-center justify-between">
          <div>
            <h3 className={`font-medium ${currentKey ? 'text-green-300' : 'text-slate-400'}`}>
              Current Encryption Key
            </h3>
            <p className={`text-sm ${currentKey ? 'text-green-400' : 'text-slate-500'}`}>
              {currentKey ? 'AES-256-GCM key is active' : 'No active encryption key'}
            </p>
          </div>
          {currentKey && (
            <button
              onClick={clearCurrentKey}
              className="text-slate-400 hover:text-red-400 transition-colors duration-200"
            >
              <Trash2 className="w-5 h-5" />
            </button>
          )}
        </div>
      </div>

      {/* Key Generation */}
      <div className="space-y-6">
        <div>
          <h3 className="text-lg font-medium text-white mb-4">Generate New Key</h3>
          <button
            onClick={generateNewKey}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 px-4 rounded-lg transition-colors duration-200 flex items-center justify-center space-x-2"
          >
            <RefreshCw className="w-5 h-5" />
            <span>Generate 256-bit AES Key</span>
          </button>
        </div>

        {/* Key Display */}
        {keyData && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-medium text-white">Generated Key</h3>
              <div className="flex space-x-2">
                <button
                  onClick={() => setShowKey(!showKey)}
                  className="text-slate-400 hover:text-white transition-colors duration-200"
                >
                  {showKey ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                </button>
                <button
                  onClick={copyToClipboard}
                  className="text-slate-400 hover:text-white transition-colors duration-200"
                >
                  <Copy className="w-5 h-5" />
                </button>
              </div>
            </div>
            <div className="bg-slate-900 rounded-lg p-4 border border-slate-600">
              <code className="text-sm text-green-400 font-mono break-all">
                {showKey ? keyData : '•'.repeat(keyData.length)}
              </code>
            </div>
            
            {/* Save Key */}
            <div className="flex space-x-3">
              <input
                type="text"
                value={keyName}
                onChange={(e) => setKeyName(e.target.value)}
                placeholder="Enter key name..."
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
              <button
                onClick={saveKeyToLocal}
                className="bg-teal-600 hover:bg-teal-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
              >
                Save Locally
              </button>
              <button
                onClick={downloadKey}
                className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Download</span>
              </button>
            </div>
          </div>
        )}

        {/* Key Import */}
        <div>
          <h3 className="text-lg font-medium text-white mb-4">Import Key</h3>
          <div className="space-y-3">
            <input
              type="file"
              accept=".json"
              onChange={uploadKey}
              className="block w-full text-sm text-slate-300 file:mr-4 file:py-2 file:px-4 file:rounded-lg file:border-0 file:bg-teal-600 file:text-white file:cursor-pointer hover:file:bg-teal-700 file:transition-colors file:duration-200 bg-slate-700 border border-slate-600 rounded-lg cursor-pointer"
            />
            <div className="flex space-x-3">
              <input
                type="text"
                placeholder="Or paste 64-character hex key..."
                onChange={(e) => setKeyData(e.target.value)}
                className="flex-1 px-3 py-2 bg-slate-700 border border-slate-600 rounded-lg text-white placeholder-slate-400 focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-sm font-mono"
              />
              <button
                onClick={() => importKey(keyData)}
                className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200 flex items-center space-x-2"
              >
                <Upload className="w-4 h-4" />
                <span>Import</span>
              </button>
            </div>
          </div>
        </div>

        {/* Saved Keys */}
        {savedKeys.length > 0 && (
          <div>
            <h3 className="text-lg font-medium text-white mb-4">Saved Keys</h3>
            <div className="space-y-2">
              {savedKeys.map((savedKey, index) => (
                <div key={index} className="bg-slate-700 rounded-lg p-3 flex items-center justify-between">
                  <div>
                    <p className="text-white font-medium">{savedKey.name}</p>
                    <p className="text-sm text-slate-400">Saved on {savedKey.date}</p>
                  </div>
                  <div className="flex space-x-2">
                    <button
                      onClick={() => loadSavedKey(savedKey)}
                      className="text-blue-400 hover:text-blue-300 transition-colors duration-200"
                    >
                      <Upload className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => deleteSavedKey(index)}
                      className="text-slate-400 hover:text-red-400 transition-colors duration-200"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default KeyManager;