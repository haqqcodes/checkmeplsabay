import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import httpClient, {
  getStoredToken,
} from "../api/httpClient";
import "./SocialCenter.css";

function SocialCenter() {
  const navigate = useNavigate();

  const [friends, setFriends] = useState([]);
  const [incomingRequests, setIncomingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [socialLoading, setSocialLoading] = useState(false);
  const [socialError, setSocialError] = useState("");
  const [socialBusyKey, setSocialBusyKey] = useState("");

  useEffect(() => {
    loadSocialCenter();
  }, []);

  async function loadSocialCenter() {
    const token = getStoredToken();
    if (!token) {
      setSocialError("You must be logged in.");
      return;
    }

    setSocialLoading(true);
    setSocialError("");

    try {
      const [friendsRes, incomingRes, outgoingRes] = await Promise.all([
        httpClient.get("/friends/"),
        httpClient.get("/friends/incoming/"),
        httpClient.get("/friends/outgoing/"),
      ]);

      setFriends(Array.isArray(friendsRes.data) ? friendsRes.data : []);
      setIncomingRequests(
        Array.isArray(incomingRes.data) ? incomingRes.data : []
      );
      setOutgoingRequests(
        Array.isArray(outgoingRes.data) ? outgoingRes.data : []
      );
    } catch (err) {
      setSocialError(err?.message || "Failed to load social center.");
    } finally {
      setSocialLoading(false);
    }
  }

  async function handleAcceptRequest(requestId) {
    setSocialBusyKey(`accept-${requestId}`);
    setSocialError("");

    try {
      await httpClient.post(`/friends/accept/${requestId}/`);
      await loadSocialCenter();
    } catch (err) {
      setSocialError(err?.message || "Failed to accept request.");
    } finally {
      setSocialBusyKey("");
    }
  }

  async function handleRejectRequest(requestId) {
    setSocialBusyKey(`reject-${requestId}`);
    setSocialError("");

    try {
      await httpClient.post(`/friends/reject/${requestId}/`);
      await loadSocialCenter();
    } catch (err) {
      setSocialError(err?.message || "Failed to reject request.");
    } finally {
      setSocialBusyKey("");
    }
  }

  async function handleRemoveFriend(friendId) {
    setSocialBusyKey(`remove-${friendId}`);
    setSocialError("");

    try {
      await httpClient.delete(`/friends/remove/${friendId}/`);
      await loadSocialCenter();
    } catch (err) {
      setSocialError(err?.message || "Failed to remove friend.");
    } finally {
      setSocialBusyKey("");
    }
  }

  function handleOpenUserProfile(targetUser) {
    if (!targetUser?.id || !targetUser?.role) return;

    const basePath = targetUser.role === "TEACHER" ? "/teachers" : "/students";
    navigate(`${basePath}/${targetUser.id}`);
  }

  return (
    <div className="social-page">
      <div className="social-modal"> {/* reused styles */}

        {socialError ? (
          <p className="social-modal__error">{socialError}</p>
        ) : null}

        {socialLoading ? (
          <p>Loading...</p>
        ) : (
          <div className="social-modal__sections">
            {/* Friends */}
            <section className="social-section">
              <h3>Friends</h3>
              <div className="social-content">
                {friends.length === 0 ? (
                  <p>No friends yet.</p>
                ) : (
                  <div className="social-list">
                    {friends.map((friend) => (
                      <div key={friend.id} className="social-item">
                        <button
                          type="button"
                          className="social-user-button"
                          onClick={() => handleOpenUserProfile(friend)}
                        >
                          <strong>
                            {friend.display_name || friend.username}
                          </strong>
                        </button>

                        <button
                          type="button"
                          className="btn btn--secondary social-button"
                          disabled={socialBusyKey === `remove-${friend.id}`}
                          onClick={() => handleRemoveFriend(friend.id)}
                        >
                          {socialBusyKey === `remove-${friend.id}`
                            ? "Removing..."
                            : "Remove"}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </section>

            {/* Incoming */}
            <section className="social-section">
              <h3>Incoming Requests</h3>
              <div className="social-content">
                {incomingRequests.length === 0 ? (
                  <p>No incoming requests.</p>
                ) : (
                  <div className="social-list">
                    {incomingRequests.map((request) => {
                      const sender =
                        request.sender_details ||
                        request.sender_user ||
                        request.sender;

                      return (
                        <div key={request.id} className="social-item">
                          <button
                            type="button"
                            className="social-user-button"
                            onClick={() => handleOpenUserProfile(sender)}
                          >
                            <strong>
                              {sender?.display_name ||
                                sender?.username ||
                                `User ${request.sender}`}
                            </strong>
                          </button>

                          <div className="social-item__actions">
                            <button
                              type="button"
                              className="btn btn--secondary social-button"
                              disabled={
                                socialBusyKey === `accept-${request.id}`
                              }
                              onClick={() =>
                                handleAcceptRequest(request.id)
                              }
                            >
                              {socialBusyKey === `accept-${request.id}`
                                ? "Accepting..."
                                : "Accept"}
                            </button>

                            <button
                              type="button"
                              className="btn btn--secondary social-button"
                              disabled={
                                socialBusyKey === `reject-${request.id}`
                              }
                              onClick={() =>
                                handleRejectRequest(request.id)
                              }
                            >
                              {socialBusyKey === `reject-${request.id}`
                                ? "Rejecting..."
                                : "Reject"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Outgoing */}
            <section className="social-section">
              <h3>Outgoing Requests</h3>

              <div className="social-content">
                {outgoingRequests.length === 0 ? (
                  <p>No outgoing requests.</p>
                ) : (
                  <div className="social-list">
                    {outgoingRequests.map((request) => {
                      const recipient = request.recipient;

                      return (
                        <div key={request.id} className="social-item">
                          <button
                            type="button"
                            className="social-user-button"
                            onClick={() =>
                              handleOpenUserProfile(recipient)
                            }
                          >
                            <strong>
                              {recipient?.display_name ||
                                recipient?.username ||
                                `User ${request.recipient}`}
                            </strong>
                            <span className="social-item__subtext">
                              Pending
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>
          </div>
        )}
      </div>
    </div>
  );
}

export default SocialCenter;