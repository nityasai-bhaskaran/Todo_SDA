import React, { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { api } from '../api';

function MfaSetup({ user }) {
    const [setupState, setSetupState] = useState('initial'); // 'initial', 'scanning', 'verified'
    const [mfaSecret, setMfaSecret] = useState('');
    const [mfaUri, setMfaUri] = useState('');
    const [verificationCode, setVerificationCode] = useState('');
    const [error, setError] = useState('');
    const [successMsg, setSuccessMsg] = useState('');

    const handleBeginSetup = async () => {
        try {
            setError('');
            const data = await api.setupMfa(user.email);
            setMfaSecret(data.secret);
            setMfaUri(data.uri);
            setSetupState('scanning');
        } catch (err) {
            setError(err.message);
        }
    };

    const handleVerify = async () => {
        try {
            setError('');
            await api.verifyMfa(user.email, mfaSecret, verificationCode);
            setSetupState('verified');
            setSuccessMsg('MFA has been successfully enabled on your account!');
        } catch (err) {
            setError(err.message);
        }
    };

    return (
        <div style={{ maxWidth: '600px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '1.5rem' }}>
                <span style={{ fontSize: '1.5rem' }}>🛡️</span>
                <h3 style={{ fontSize: '1.25rem', fontWeight: '700' }}>Security & Two-Factor</h3>
            </div>
            
            {error && (
                <div className="animate-fade-in" style={{ 
                    background: 'rgba(239, 68, 68, 0.1)', 
                    border: '1px solid var(--error)', 
                    color: 'var(--error)', 
                    padding: '0.75rem', 
                    borderRadius: 'var(--radius-md)', 
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                }}>
                    {error}
                </div>
            )}

            {successMsg && (
                <div className="animate-fade-in" style={{ 
                    background: 'rgba(16, 185, 129, 0.1)', 
                    border: '1px solid var(--success)', 
                    color: 'var(--success)', 
                    padding: '0.75rem', 
                    borderRadius: 'var(--radius-md)', 
                    marginBottom: '1rem',
                    fontSize: '0.875rem'
                }}>
                    {successMsg}
                </div>
            )}

            {setupState === 'initial' && (
                <div className="animate-slide-up">
                    <p style={{ color: 'var(--text-muted)', marginBottom: '1.5rem', lineHeight: '1.6' }}>
                        Protect your account with an extra layer of security. Once enabled, you'll need to provide a code from your authenticator app to sign in.
                    </p>
                    <button onClick={handleBeginSetup} className="btn btn-primary">
                        Configure Authentication App
                    </button>
                </div>
            )}

            {setupState === 'scanning' && (
                <div className="animate-slide-up" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', alignItems: 'center', textAlign: 'center' }}>
                    <p style={{ color: 'var(--text-main)', fontWeight: '600' }}>Scan the QR Code</p>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Use Google Authenticator, Authy, or any TOTP app.</p>
                    
                    <div style={{ background: 'white', padding: '1.5rem', borderRadius: 'var(--radius-md)', boxShadow: '0 4px 20px rgba(0,0,0,0.2)' }}>
                        <QRCodeSVG value={mfaUri} size={180} />
                    </div>

                    <div style={{ width: '100%' }}>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem', marginBottom: '0.5rem' }}>Manual Setup Code:</p>
                        <code style={{ 
                            background: 'var(--bg-tertiary)', 
                            padding: '0.5rem 1rem', 
                            borderRadius: 'var(--radius-sm)', 
                            fontSize: '1rem', 
                            color: 'var(--primary)',
                            letterSpacing: '0.1em'
                        }}>
                            {mfaSecret}
                        </code>
                    </div>

                    <div style={{ width: '100%', maxWidth: '320px', display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                        <div className="input-group" style={{ marginBottom: 0 }}>
                            <label>Verification Code</label>
                            <input
                                type="text"
                                placeholder="000 000"
                                className="input-field"
                                style={{ textAlign: 'center', fontSize: '1.25rem', letterSpacing: '0.2em' }}
                                value={verificationCode}
                                onChange={(e) => setVerificationCode(e.target.value)}
                                maxLength={6}
                            />
                        </div>
                        <button onClick={handleVerify} className="btn btn-primary" style={{ width: '100%' }}>Enable MFA</button>
                        <button onClick={() => setSetupState('initial')} className="btn btn-ghost" style={{ width: '100%' }}>Cancel</button>
                    </div>
                </div>
            )}

            {setupState === 'verified' && (
                <div className="animate-fade-in" style={{ display: 'flex', alignItems: 'center', gap: '1rem', color: 'var(--success)' }}>
                    <div style={{ 
                        width: '48px', 
                        height: '48px', 
                        borderRadius: '50%', 
                        background: 'rgba(16, 185, 129, 0.1)',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '1.5rem'
                    }}>
                        ✓
                    </div>
                    <div>
                        <p style={{ fontWeight: '700', fontSize: '1.1rem' }}>Two-factor authentication is active</p>
                        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Your account is secured with TOTP.</p>
                    </div>
                </div>
            )}
        </div>
    );
}

export default MfaSetup;
