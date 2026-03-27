import { useState, useEffect, useCallback } from "react";
import { ArrowLeft, UserPlus, Users, Bell, Swords, Copy, Check } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/lib/auth-context";
import { playClick, playCorrect, playWrong } from "@/lib/sounds";
import type { Tables } from "@/integrations/supabase/types";

type Profile = Tables<"profiles">;
type Friend = Tables<"friends">;

interface FriendWithProfile extends Friend {
  profile: Profile;
}

interface Props {
  onBack: () => void;
  onChallenge: (friendUserId: string, friendName: string) => void;
}

export default function FriendsScreen({ onBack, onChallenge }: Props) {
  const { user } = useAuth();
  const [tab, setTab] = useState<"friends" | "requests" | "add">("friends");
  const [friends, setFriends] = useState<FriendWithProfile[]>([]);
  const [pendingRequests, setPendingRequests] = useState<FriendWithProfile[]>([]);
  const [friendCode, setFriendCode] = useState("");
  const [myProfile, setMyProfile] = useState<Profile | null>(null);
  const [message, setMessage] = useState("");
  const [copied, setCopied] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchData = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    // Get my profile
    const { data: profile } = await supabase
      .from("profiles")
      .select("*")
      .eq("user_id", user.id)
      .single();
    setMyProfile(profile);

    // Get accepted friends
    const { data: friendRows } = await supabase
      .from("friends")
      .select("*")
      .eq("status", "accepted")
      .or(`requester_id.eq.${user.id},addressee_id.eq.${user.id}`);

    if (friendRows) {
      const friendUserIds = friendRows.map(f =>
        f.requester_id === user.id ? f.addressee_id : f.requester_id
      );
      if (friendUserIds.length > 0) {
        const { data: profiles } = await supabase
          .from("profiles")
          .select("*")
          .in("user_id", friendUserIds);
        const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
        setFriends(friendRows.map(f => ({
          ...f,
          profile: profileMap.get(f.requester_id === user.id ? f.addressee_id : f.requester_id)!,
        })).filter(f => f.profile));
      } else {
        setFriends([]);
      }
    }

    // Get pending requests (where I'm the addressee)
    const { data: pendingRows } = await supabase
      .from("friends")
      .select("*")
      .eq("addressee_id", user.id)
      .eq("status", "pending");

    if (pendingRows && pendingRows.length > 0) {
      const requesterIds = pendingRows.map(r => r.requester_id);
      const { data: profiles } = await supabase
        .from("profiles")
        .select("*")
        .in("user_id", requesterIds);
      const profileMap = new Map((profiles || []).map(p => [p.user_id, p]));
      setPendingRequests(pendingRows.map(r => ({
        ...r,
        profile: profileMap.get(r.requester_id)!,
      })).filter(r => r.profile));
    } else {
      setPendingRequests([]);
    }

    setLoading(false);
  }, [user]);

  useEffect(() => { fetchData(); }, [fetchData]);

  // Realtime subscription for instant updates
  useEffect(() => {
    if (!user) return;
    const channel = supabase
      .channel('friends-realtime')
      .on('postgres_changes', {
        event: '*',
        schema: 'public',
        table: 'friends',
      }, () => {
        fetchData();
      })
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user, fetchData]);

  const handleAddFriend = async () => {
    if (!user || !friendCode.trim()) return;
    playClick();
    setMessage("");

    const code = friendCode.trim().toLowerCase();

    // Find user by code
    const { data: target } = await supabase
      .from("profiles")
      .select("*")
      .ilike("user_code", code)
      .single();

    if (!target) {
      setMessage("No player found with that code.");
      playWrong();
      return;
    }
    if (target.user_id === user.id) {
      setMessage("That's your own code!");
      playWrong();
      return;
    }

    // Check if already friends or pending
    const { data: existing } = await supabase
      .from("friends")
      .select("*")
      .or(`and(requester_id.eq.${user.id},addressee_id.eq.${target.user_id}),and(requester_id.eq.${target.user_id},addressee_id.eq.${user.id})`);

    if (existing && existing.length > 0) {
      setMessage("Friend request already exists!");
      playWrong();
      return;
    }

    const { error } = await supabase.from("friends").insert({
      requester_id: user.id,
      addressee_id: target.user_id,
    });

    if (error) {
      setMessage("Failed to send request.");
      playWrong();
    } else {
      setMessage(`Request sent to ${target.display_name}!`);
      playCorrect();
      setFriendCode("");
    }
  };

  const handleAccept = async (friendId: string) => {
    playClick();
    await supabase.from("friends").update({ status: "accepted" }).eq("id", friendId);
    playCorrect();
    fetchData();
  };

  const handleReject = async (friendId: string) => {
    playClick();
    await supabase.from("friends").update({ status: "rejected" }).eq("id", friendId);
    fetchData();
  };

  const handleCopyCode = () => {
    if (myProfile) {
      navigator.clipboard.writeText(myProfile.user_code);
      setCopied(true);
      playClick();
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const tabs = [
    { label: "Friends", value: "friends" as const, icon: Users },
    { label: "Requests", value: "requests" as const, icon: Bell, badge: pendingRequests.length },
    { label: "Add", value: "add" as const, icon: UserPlus },
  ];

  return (
    <div className="flex flex-col min-h-screen px-4 py-6 max-w-md mx-auto">
      <div className="flex items-center gap-3 mb-4">
        <button onClick={onBack} className="p-2 rounded-xl hover:bg-secondary transition-colors">
          <ArrowLeft className="w-5 h-5" />
        </button>
        <h2 className="font-display text-2xl font-bold">Friends</h2>
      </div>

      {/* My code */}
      {myProfile && (
        <div className="game-card p-4 mb-4 flex items-center justify-between animate-slide-up">
          <div>
            <p className="text-xs text-muted-foreground">Your Friend Code</p>
            <p className="font-display text-xl font-bold tracking-widest">{myProfile.user_code}</p>
          </div>
          <button onClick={handleCopyCode} className="p-2 rounded-xl hover:bg-secondary transition-colors">
            {copied ? <Check className="w-5 h-5 text-success" /> : <Copy className="w-5 h-5 text-muted-foreground" />}
          </button>
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-4">
        {tabs.map(t => (
          <button
            key={t.value}
            onClick={() => { playClick(); setTab(t.value); }}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-display text-sm font-semibold transition-colors ${
              tab === t.value ? "bg-primary text-primary-foreground" : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
            }`}
          >
            <t.icon className="w-4 h-4" />
            {t.label}
            {t.badge ? (
              <span className="ml-1 w-5 h-5 rounded-full bg-destructive text-destructive-foreground text-xs flex items-center justify-center">
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Friends list */}
      {tab === "friends" && (
        <div className="flex flex-col gap-2">
          {loading ? (
            <p className="text-center text-muted-foreground py-8">Loading...</p>
          ) : friends.length === 0 ? (
            <div className="text-center py-12">
              <Users className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="font-display font-bold">No friends yet</p>
              <p className="text-sm text-muted-foreground">Share your code to add friends!</p>
            </div>
          ) : (
            friends.map(f => (
              <div key={f.id} className="game-card flex items-center gap-3 px-4 py-3 rounded-xl animate-slide-up">
                <span className="text-2xl">{f.profile.avatar_emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-sm truncate">{f.profile.display_name}</p>
                  <p className="text-xs text-muted-foreground">{f.profile.games_played} games played</p>
                </div>
                <button
                  onClick={() => { playClick(); onChallenge(f.profile.user_id, f.profile.display_name); }}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-xl bg-primary/20 text-primary font-display text-xs font-bold hover:bg-primary/30 transition-colors"
                >
                  <Swords className="w-3.5 h-3.5" />
                  Challenge
                </button>
              </div>
            ))
          )}
        </div>
      )}

      {/* Pending requests */}
      {tab === "requests" && (
        <div className="flex flex-col gap-2">
          {pendingRequests.length === 0 ? (
            <div className="text-center py-12">
              <Bell className="w-12 h-12 text-muted-foreground mx-auto mb-3" />
              <p className="font-display font-bold">No pending requests</p>
            </div>
          ) : (
            pendingRequests.map(r => (
              <div key={r.id} className="game-card flex items-center gap-3 px-4 py-3 rounded-xl animate-slide-up">
                <span className="text-2xl">{r.profile.avatar_emoji}</span>
                <div className="flex-1 min-w-0">
                  <p className="font-display font-bold text-sm truncate">{r.profile.display_name}</p>
                  <p className="text-xs text-muted-foreground">wants to be friends</p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => handleAccept(r.id)} className="px-3 py-1.5 rounded-xl bg-success/20 text-success font-display text-xs font-bold">
                    Accept
                  </button>
                  <button onClick={() => handleReject(r.id)} className="px-3 py-1.5 rounded-xl bg-destructive/20 text-destructive font-display text-xs font-bold">
                    Reject
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {/* Add friend */}
      {tab === "add" && (
        <div className="flex flex-col gap-4 animate-slide-up">
          <p className="text-sm text-muted-foreground text-center">
            Enter your friend's code to send them a request
          </p>
          <div className="game-card p-1 rounded-xl">
            <input
              type="text"
              placeholder="Enter friend code (e.g. tirumala@12)"
              value={friendCode}
              onChange={(e) => setFriendCode(e.target.value)}
              maxLength={30}
              className="w-full bg-transparent px-4 py-3 rounded-xl font-display text-lg text-center text-foreground placeholder:text-muted-foreground placeholder:text-sm outline-none"
            />
          </div>
          <button
            onClick={handleAddFriend}
            disabled={friendCode.trim().length < 3}
            className="btn-easy flex items-center justify-center gap-2 px-6 py-3 rounded-2xl text-lg transition-all disabled:opacity-50"
          >
            <UserPlus className="w-5 h-5" />
            Send Request
          </button>
          {message && (
            <p className={`text-sm text-center font-body ${message.includes("sent") ? "text-success" : "text-destructive"}`}>
              {message}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
