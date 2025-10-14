"use client";
import React, { useEffect, useState, useRef } from "react";
import { io } from "socket.io-client";
import { useUser } from "@clerk/nextjs";
import { useOrganizationClient } from "@/context/OrganizationContext";

export default function ChatPage() {
  const [socket, setSocket] = useState(null);
  const [roomID, setRoomID] = useState("");
  const [username, setUsername] = useState("");
  const [orgName, setOrgName] = useState("");
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const { user } = useUser();
  const { selectedOrg } = useOrganizationClient();
  const messagesEndRef = useRef(null);
  const [previewImage, setPreviewImage] = useState(null);
  const [fileInput, setFileInput] = useState(null);

  const currentUserId = user?.id;

  // Whenever user OR selectedOrg changes
  useEffect(() => {
    if (!selectedOrg) return;

    setRoomID(selectedOrg._id);
    setOrgName(selectedOrg.name);
    setUsername(user?.fullName || user?.username || "Anonymous");
  }, [user, selectedOrg]);

  // Fetch stored messages when roomID changes
  useEffect(() => {
    if (!roomID) return;

    fetch(`/api/store-retrive-chat?orgId=${roomID}`)
      .then((res) => res.json())
      .then((data) => setMessages(data))
      .catch((err) => console.error("Fetch messages error:", err));
  }, [roomID]);

  // Connect socket on roomID change
  useEffect(() => {
    if (!roomID || !username) return;

    const socketInstance = io("http://localhost:8000");
    setSocket(socketInstance);

    socketInstance.emit("join-room", roomID, username);

    socketInstance.on("chat-message", (msg) => {
      setMessages((prev) => [...prev, msg]);
    });

    return () => {
      socketInstance.disconnect();
    };
  }, [roomID, username]);

  // Auto-scroll on new messages
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  //downloadImage  
  const downloadImage = (url) => {
    const link = document.createElement("a");
    link.href = url;
    link.download = "chat-image"; // you can set filename here
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };


  const sendMessage = async () => {
    if ((!messageInput.trim() && !fileInput) || !socket || !roomID || !username) return;

    if (fileInput ) {

    const fileName = fileInput.name.toLowerCase();

    const ext = fileName.substring(fileName.lastIndexOf(".") + 1);

    const allowedExtensions = [
    "jpg",
    "jpeg",
    "png",
    "gif",
    "bmp",
    "ico",
    "webp",
    "avif",
    "svg",
    "apng",
    "tiff",
    "tif",
    "heic",
    "heif",
  ];

    if (!allowedExtensions.includes(ext) || !fileInput.type.startsWith("image/")) {
      alert(
        `'${fileInput.name}' is not a supported image type.\n\nAllowed types:\n${allowedExtensions.join(
          ", "
        )}`
      );
      setFileInput(null);
      return;
    }

      const formData = new FormData();
      formData.append("file", fileInput);

      try {
        const res = await fetch("/api/upload-file", {method: "POST", body: formData});
        const data = await res.json();

        if (data.fileUrl) {
          const fileMsg = {
            organizationId: roomID,
            userid: user.id,
            mess: data.fileUrl,
            username,
            timestamp: new Date(),
            msgtype: "image",
          };

          socket.emit("user-message", fileMsg);
          setMessages((prev) => [...prev, fileMsg]);
          try{
            await fetch("/api/upload-file/saveMsg", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
              },
              body: JSON.stringify(fileMsg),
            });
          }
          catch(err){
            console.error("Message save failed:", err);x``
          }
        }
      } catch (err) {
        console.error("File upload failed:", err);
      }
      setFileInput(null);
      return;
    }

    //Text message logic (only when no image)
    const newMsg = {
      organizationId: roomID,
      userid: user.id,
      mess: messageInput.trim(),
      username,
      timestamp: new Date(),
      msgtype: "text",
    };

    socket.emit("user-message", newMsg);

    try {
      await fetch(`/api/store-retrive-chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newMsg),
      });
    } catch (err) {
      console.error("Message save failed:", err);
    }

    setMessages((prev) => [...prev, newMsg]);
    setMessageInput("");
  };


  return (
    <div className="w-full max-w-[1300px] mx-auto mb-10 font-sans p-4 border border-gray-300 rounded-2xl shadow-xl bg-gradient-to-br from-gray-50 to-gray-100">
      <h1 className="text-center text-gray-900 text-2xl md:text-3xl font-extrabold mb-1">
        {orgName ? `💬 ${orgName} Chat` : "💬 Chat"}
      </h1>

      <div className="min-h-[450px] max-h-[450px] overflow-y-auto p-6 border border-gray-300 rounded-xl mb-5 bg-white shadow-inner">
        {messages.length === 0 && (
          <p className="text-gray-500 text-center text-lg">
            No messages yet. Start the conversation!
          </p>
        )}

        {messages.map((msg, idx) => {
          const isMine = msg.userid === currentUserId;
          const content = msg.mess || msg.message;

          return (
            <div
              key={idx}
              className={`flex ${isMine ? "justify-end" : "justify-start"} mb-3`}
            >
              <div
                className={`px-5 py-3 rounded-2xl shadow-md max-w-md break-words text-white ${
                  isMine ? "bg-blue-600 text-right" : "bg-gray-600 text-left"
                }`}
              >
                <p className="text-sm font-semibold mb-1">{msg.username}</p>

                {msg.msgtype === "image" ? (
                  <img
                    src={content}
                    alt="sent"
                    className="rounded-lg max-w-[300px] cursor-pointer"
                    onClick={() => setPreviewImage(content)}
                  />
                ) : (
                  <p className="text-lg">{content}</p>
                )}

                <p className="text-xs text-gray-200 mt-1">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: "2-digit",
                    minute: "2-digit",
                  })}
                </p>
              </div>
              {previewImage && (
                <div className="fixed inset-0 flex items-center justify-center bg-black bg-opacity-70 z-50">
                  <div className="bg-white p-4 rounded-lg shadow-lg relative max-w-[90%] max-h-[90%]">
                    <button
                      onClick={() => setPreviewImage(null)}
                      className="absolute top-2 right-2 bg-red-500 text-white px-3 py-1 rounded-md"
                    >
                      ✖ Close
                    </button>
                    <img
                      src={previewImage}
                      alt="Preview"
                      className="max-w-full max-h-[70vh] rounded-lg mx-auto"
                    />
                    <div className="text-center mt-4">
                      <button
                        onClick={() => downloadImage(previewImage)}
                        className="bg-blue-600 text-white px-5 py-2 rounded-lg hover:bg-blue-700"
                      >
                        ⬇ Download
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
            
          );
        })}

        <div ref={messagesEndRef} />
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <input 
          type="file"
          onChange={(e) => setFileInput(e.target.files[0])}
          multiple accept="image/*"
          className="mb-3 sm:mb-0"
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
        />
        <input
          type="text"
          placeholder="Type a message..."
          value={messageInput}
          onChange={(e) => setMessageInput(e.target.value)}
          className="flex-grow p-4 rounded-xl border border-gray-300 focus:outline-none focus:ring-2 focus:ring-blue-500 text-lg shadow-sm"
          onKeyDown={(e) => {
            if (e.key === "Enter") sendMessage();
          }}
        />
        <button
          onClick={sendMessage}
          className="bg-blue-600 text-white px-8 py-4 rounded-xl hover:bg-blue-700 transition-colors text-lg font-bold shadow-md"
        >
          Send
        </button>
      </div>
    </div>
  );
}
