import React, { useRef, useState, useEffect } from 'react';
import { motion, useMotionValue, useDragControls } from 'framer-motion';
import { Trash2 } from 'lucide-react';

function PostItCard({ message, supabase, session, boardRef, activeDragId, setActiveDragId }) {
  const cardRef = useRef(null);
  const timerRef = useRef(null);
  const startPointRef = useRef({ x: 0, y: 0 });

  const [isDeleting, setIsDeleting] = useState(false);
  const [isGrabbed, setIsGrabbed] = useState(false);
  const [isEditingCard, setIsEditingCard] = useState(false);
  const [editNickname, setEditNickname] = useState(message.nickname);
  const [editContent, setEditContent] = useState(message.content);
  const [editLoading, setEditLoading] = useState(false);

  const dragX = useMotionValue(0);
  const dragY = useMotionValue(0);
  const dragControls = useDragControls();

  // Check if current user is the author of this post-it
  const isMyPostIt = session?.user?.id && message.writer_id === session.user.id;

  // Sync inputs with message updates (e.g. from Realtime)
  useEffect(() => {
    setEditNickname(message.nickname);
    setEditContent(message.content);
  }, [message.nickname, message.content]);

  // Whenever remote coordinates update, reset Framer Motion internal drag offsets
  useEffect(() => {
    dragX.set(0);
    dragY.set(0);
  }, [message.x, message.y, dragX, dragY]);

  const handlePointerDown = (e) => {
    if (!isMyPostIt || isEditingCard) return;

    // Record initial coordinates to verify distance moved
    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY) || 0;
    startPointRef.current = { x: clientX, y: clientY };

    // Clear any previous timer
    if (timerRef.current) clearTimeout(timerRef.current);

    // Start 500ms long-press timer
    timerRef.current = setTimeout(() => {
      setIsGrabbed(true);
      setActiveDragId(message.id);
      dragControls.start(e, { snapToCursor: false });
    }, 500);
  };

  const handlePointerUpOrCancel = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handlePointerMove = (e) => {
    if (!timerRef.current) return;

    const clientX = e.clientX || (e.touches && e.touches[0]?.clientX) || 0;
    const clientY = e.clientY || (e.touches && e.touches[0]?.clientY) || 0;

    const distance = Math.sqrt(
      Math.pow(clientX - startPointRef.current.x, 2) +
      Math.pow(clientY - startPointRef.current.y, 2)
    );

    // Cancel drag initiation if they move their pointer more than 8 pixels before long-press fires
    if (distance > 8) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleDragStart = () => {
    setActiveDragId(message.id);
  };

  const handleDragEnd = async (event, info) => {
    setIsGrabbed(false);
    if (!boardRef.current || !cardRef.current) {
      setActiveDragId(null);
      return;
    }

    const boardRect = boardRef.current.getBoundingClientRect();
    const cardRect = cardRef.current.getBoundingClientRect();

    let relativeX = ((cardRect.left - boardRect.left) / boardRect.width) * 100;
    let relativeY = ((cardRect.top - boardRect.top) / boardRect.height) * 100;

    relativeX = Math.max(0, Math.min(88, relativeX));
    relativeY = Math.max(0, Math.min(88, relativeY));

    dragX.set(0);
    dragY.set(0);

    try {
      const { error } = await supabase
        .from('messages')
        .update({
          x_position: parseFloat(relativeX.toFixed(2)),
          y_position: parseFloat(relativeY.toFixed(2))
        })
        .eq('id', message.id);

      if (error) throw error;
    } catch (err) {
      console.error('위치 업데이트 실패:', err.message);
    } finally {
      setActiveDragId(null);
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    if (!editNickname.trim() || !editContent.trim()) return;
    setEditLoading(true);
    try {
      const { error } = await supabase
        .from('messages')
        .update({
          sender: editNickname.trim(),
          content: editContent.trim()
        })
        .eq('id', message.id);
      if (error) throw error;
      setIsEditingCard(false);
    } catch (err) {
      alert(`수정 실패: ${err.message}`);
    } finally {
      setEditLoading(false);
    }
  };

  const handleDelete = async (e) => {
    e.stopPropagation();
    if (window.confirm('이 포스트잇 메시지를 삭제하시겠습니까?')) {
      setIsDeleting(true);
      try {
        const { error } = await supabase
          .from('messages')
          .delete()
          .eq('id', message.id);

        if (error) throw error;
      } catch (err) {
        alert(`삭제 실패: ${err.message}`);
        setIsDeleting(false);
      }
    }
  };

  const colorMap = {
    '#FEF08A': '#854D0E', // yellow
    '#BBF7D0': '#166534', // green
    '#BAE6FD': '#075985', // blue
    '#FBCFE8': '#9D174D', // pink
    '#E9D5FF': '#6B21A8', // purple
  };

  const textColor = colorMap[message.color] || '#334155';

  return (
    <motion.div
      ref={cardRef}
      drag={isMyPostIt && !isEditingCard}
      dragControls={dragControls}
      dragListener={false}
      dragConstraints={boardRef}
      dragMomentum={false}
      dragElastic={0}
      onDragStart={handleDragStart}
      onDragEnd={handleDragEnd}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUpOrCancel}
      onPointerCancel={handlePointerUpOrCancel}
      onPointerMove={handlePointerMove}
      onDoubleClick={(e) => {
        if (isMyPostIt && !isEditingCard) {
          setIsEditingCard(true);
          e.stopPropagation();
        }
      }}
      style={{
        position: 'absolute',
        left: `${message.x}%`,
        top: `${message.y}%`,
        backgroundColor: message.color,
        color: textColor,
        rotate: isGrabbed ? 0 : (message.rotation || 0),
        scale: isGrabbed ? 1.06 : 1,
        x: dragX,
        y: dragY,
        zIndex: activeDragId === message.id ? 999 : 10,
        touchAction: 'none' // Prevent scrolling on touch devices during long-press
      }}
      whileHover={isMyPostIt && !isEditingCard ? { scale: 1.03, rotate: (message.rotation || 0) + 1, zIndex: 30 } : {}}
      transition={{ type: 'spring', stiffness: 350, damping: 25 }}
      className={`absolute w-56 p-4 rounded-xl postit-shadow border border-black/5 select-none transition-shadow group duration-200 ${
        isMyPostIt && !isEditingCard ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      } ${isGrabbed ? 'shadow-2xl ring-2 ring-indigo-500/20' : ''} ${
        isDeleting ? 'opacity-20 pointer-events-none' : 'opacity-100'
      }`}
    >
      {isEditingCard ? (
        <form onSubmit={handleSaveEdit} className="flex flex-col h-full justify-between animate-fade-in" onClick={(e) => e.stopPropagation()} onPointerDown={(e) => e.stopPropagation()}>
          <div className="space-y-1.5">
            <input
              type="text"
              value={editNickname}
              onChange={(e) => setEditNickname(e.target.value)}
              className="w-full bg-black/5 border border-black/10 rounded px-1.5 py-0.5 text-[10px] font-bold uppercase placeholder:text-black/30 focus:outline-none focus:border-black/30 text-current"
              placeholder="작성자"
              maxLength={15}
              required
            />
            <textarea
              value={editContent}
              onChange={(e) => setEditContent(e.target.value)}
              className="w-full bg-black/5 border border-black/10 rounded px-1.5 py-1 text-xs font-semibold placeholder:text-black/30 focus:outline-none focus:border-black/30 resize-none text-current"
              placeholder="메시지 내용"
              rows={4}
              maxLength={120}
              required
            />
          </div>
          <div className="flex justify-end gap-1.5 mt-2">
            <button
              type="button"
              onClick={() => {
                setEditNickname(message.nickname);
                setEditContent(message.content);
                setIsEditingCard(false);
              }}
              className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-black/10 hover:bg-black/15 transition-colors cursor-pointer"
            >
              취소
            </button>
            <button
              type="submit"
              disabled={editLoading}
              className="text-[10px] font-extrabold px-2 py-0.5 rounded bg-indigo-600 text-white hover:bg-indigo-750 transition-colors disabled:opacity-50 cursor-pointer"
            >
              {editLoading ? '...' : '저장'}
            </button>
          </div>
        </form>
      ) : (
        <>
          {/* Remove Button (appears on card hover, visible only to author) */}
          {isMyPostIt && (
            <button
              onClick={handleDelete}
              className="absolute top-2.5 right-2.5 p-1 rounded-lg text-black/15 hover:text-rose-600 hover:bg-black/5 opacity-0 group-hover:opacity-100 transition-all duration-150"
              title="포스트잇 삭제"
            >
              <Trash2 size={13} />
            </button>
          )}

          {/* Nickname / Sender */}
          <div className="text-[10px] font-bold uppercase tracking-wider opacity-60 mb-1 border-b border-black/5 pb-1 flex justify-between items-center">
            <span>{message.nickname}</span>
            {message.emoji && <span className="text-sm select-none">{message.emoji}</span>}
          </div>

          {/* Message Content Body */}
          <p className="text-xs font-semibold leading-relaxed break-words whitespace-pre-wrap">
            {message.content}
          </p>
        </>
      )}

      {/* Fold corner decoration for paper look */}
      <div
        className="absolute bottom-0 right-0 w-4 h-4 rounded-tl-lg bg-black/10 pointer-events-none"
        style={{
          borderBottomRightRadius: '0.75rem',
          clipPath: 'polygon(100% 0, 0 100%, 100% 100%)'
        }}
      />
    </motion.div>
  );
}

export default PostItCard;
