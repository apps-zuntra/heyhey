import React, { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from './supabase';
import { assertResult } from './errors';
import type { UserProfile, WorkspacePurpose } from '../types';

export interface AuthSession { token:string; user:UserProfile; expires_at:string }
interface AuthContextType {
  user:UserProfile|null; session:AuthSession|null; loading:boolean; authError:string|null;
  signIn:(email:string,password:string)=>Promise<void>;
  signUp:(email:string,password:string,fullName:string,workspaceName?:string,purpose?:WorkspacePurpose,accountMode?:'individual'|'company')=>Promise<{requiresVerification:boolean;recoveryCode:string}>;
  recoverAccount:(email:string,recoveryCode:string,newPassword:string)=>Promise<string>;
  signOut:()=>Promise<void>; signOutAll:()=>Promise<void>; changePassword:(oldPassword:string,newPassword:string)=>Promise<void>;
}
interface RpcAuthResult { error?:string; token?:string; id?:string; email?:string; full_name?:string; avatar_url?:string; created_at?:string; expires_at?:string; recovery_code?:string }

const AuthContext=createContext<AuthContextType|undefined>(undefined);
const SESSION_KEY='zuntra_secure_session';
function db(){if(!supabase)throw new Error('Cloud database is not configured.');return supabase;}
function loadStoredSession():AuthSession|null{try{const raw=localStorage.getItem(SESSION_KEY);if(!raw)return null;const value=JSON.parse(raw) as AuthSession;if(!value?.token||!Number.isFinite(Date.parse(value.expires_at))||Date.parse(value.expires_at)<=Date.now()){localStorage.removeItem(SESSION_KEY);return null;}return value;}catch{return null;}}
function remember(value:AuthSession|null){try{if(value)localStorage.setItem(SESSION_KEY,JSON.stringify(value));else localStorage.removeItem(SESSION_KEY);}catch{/* storage is optional */}}
function fromRpc(value:RpcAuthResult):AuthSession{if(value.error)throw new Error(value.error);if(!value.token||!value.id||!value.email||!value.full_name)throw new Error('The server did not return a valid session.');return{token:value.token,expires_at:value.expires_at??new Date(Date.now()+30*86400000).toISOString(),user:{id:value.id,email:value.email,full_name:value.full_name,avatar_url:value.avatar_url,created_at:value.created_at??new Date().toISOString()}};}
function passwordCheck(password:string){if(password.length<8)throw new Error('Password must be at least 8 characters.');if(new TextEncoder().encode(password).length>72)throw new Error('Password must be no more than 72 bytes.');}

export const AuthProvider:React.FC<{children:React.ReactNode}>=({children})=>{
  const [session,setSession]=useState<AuthSession|null>(loadStoredSession);const [loading,setLoading]=useState<boolean>(()=>Boolean(session));const [authError,setAuthError]=useState<string|null>(null);
  useEffect(()=>{let live=true;const restore=async()=>{const stored=loadStoredSession();if(!stored){setLoading(false);return;}try{const {data,error}=await db().rpc('zuntra_validate_session',{p_token:stored.token});if(!live)return;if(error)throw error;if(!data){remember(null);setSession(null);return;}const fresh=fromRpc(data as RpcAuthResult);setSession(fresh);remember(fresh);}catch{if(live){setSession(null);setAuthError('We could not verify your session. Check your connection and reload.');}}finally{if(live)setLoading(false);}};void restore();return()=>{live=false;};},[]);
  const signIn=async(email:string,password:string)=>{setAuthError(null);if(!email.trim()||!password)throw new Error('Enter your email and password.');const {data,error}=await db().rpc('zuntra_login',{p_email:email.trim().toLowerCase(),p_password:password});if(error)throw new Error(error.message);const fresh=fromRpc((data??{}) as RpcAuthResult);setSession(fresh);remember(fresh);};
  const signUp=async(email:string,password:string,fullName:string,workspaceName?:string,purpose:WorkspacePurpose='business',accountMode:'individual'|'company'='individual')=>{setAuthError(null);passwordCheck(password);if(!fullName.trim())throw new Error('Enter your full name.');const avatarUrl=`https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(email.trim())}`;const {data,error}=await db().rpc('zuntra_register',{p_email:email.trim().toLowerCase(),p_password:password,p_full_name:fullName.trim(),p_avatar_url:avatarUrl});if(error)throw new Error(error.message);const result=(data??{}) as RpcAuthResult;const fresh=fromRpc(result);setSession(fresh);remember(fresh);try{const name=workspaceName?.trim()||(accountMode==='individual'?`${fullName.trim()}'s personal space`:fullName.trim());const slug=`${name.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')||'workspace'}-${Date.now().toString(36)}`;const workspace=assertResult(await db().rpc('zuntra_create_workspace',{p_token:fresh.token,p_name:name,p_slug:slug,p_purpose:purpose,p_primary_color:'#d6f279',p_secondary_color:'#60794c',p_default_theme:purpose==='event'?'obsidian':purpose==='product'?'emerald':purpose==='creator'?'indigo':'ivory'})) as {id:string};assertResult(await db().rpc('zuntra_update_workspace',{p_token:fresh.token,p_workspace_id:workspace.id,p_changes:{card_settings:{account_mode:accountMode}}}));localStorage.setItem(`zuntra_workspace:${fresh.user.id}`,workspace.id);}catch{setAuthError('Your account is ready, but workspace setup needs another try.');}return{requiresVerification:false,recoveryCode:result.recovery_code??''};};
  const recoverAccount=async(email:string,recoveryCode:string,newPassword:string)=>{passwordCheck(newPassword);const result=assertResult(await db().rpc('zuntra_recover_account',{p_email:email.trim().toLowerCase(),p_recovery_code:recoveryCode.trim(),p_new_password:newPassword})) as {error?:string;recovery_code?:string};if(result.error)throw new Error(result.error);if(!result.recovery_code)throw new Error('Recovery completed without a replacement code. Contact support.');return result.recovery_code;};
  const signOut=async()=>{if(session?.token)await db().rpc('zuntra_signout',{p_token:session.token});remember(null);setSession(null);setAuthError(null);};
  const signOutAll=async()=>{if(session?.token)assertResult(await db().rpc('zuntra_signout_all',{p_token:session.token}));remember(null);setSession(null);setAuthError(null);};
  const changePassword=async(oldPassword:string,newPassword:string)=>{if(!session?.token)throw new Error('Sign in to change your password.');passwordCheck(newPassword);const result=assertResult(await db().rpc('zuntra_change_password',{p_token:session.token,p_old_password:oldPassword,p_new_password:newPassword})) as {error?:string};if(result?.error)throw new Error(result.error);};
  return <AuthContext.Provider value={{user:session?.user??null,session,loading,authError,signIn,signUp,recoverAccount,signOut,signOutAll,changePassword}}>{children}</AuthContext.Provider>;
};
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used within an AuthProvider');return value;}
