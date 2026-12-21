import React, { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { Link, useNavigate } from 'react-router-dom';
import {
  BookmarkCheck,
  Plus,
  Sparkles,
  Utensils,
  AlertTriangle,
  Pencil,
  Trash2,
  ShoppingBag,
  Loader2,
  X,
  CheckCircle2,
} from 'lucide-react';
import { savedMenuService } from '../services/savedMenuService';
import { openChatbotWidget } from '../services/chatbotService';
import type { SavedMenuResponse } from '../services/types';
import { useToast } from '../hooks/useToast';
import { extractErrorMessage } from '../services/apiClient';
import { formatVnd } from '../hooks/useFormatters';

export const MySavedMenusPage: React.FC = () => {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [menus, setMenus] = useState<SavedMenuResponse[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [deletingId, setDeletingId] = useState<number | null>(null);

  const [editingMenu, setEditingMenu] = useState<SavedMenuResponse | null>(null);
  const [editName, setEditName] = useState<string>('');
  const [editNote, setEditNote] = useState<string>('');
  const [editTables, setEditTables] = useState<number>(5);
  const [savingEdit, setSavingEdit] = useState<boolean>(false);

  const fetchMenus = async () => {
    try {
      setLoading(true);
      const data = await savedMenuService.listSavedMenus();
      setMenus(data);
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể tải danh sách thực đơn đã lưu.'), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void fetchMenus();
  }, []);

  const openEditModal = (menu: SavedMenuResponse) => {
    setEditingMenu(menu);
    setEditName(menu.name);
    setEditNote(menu.note || '');
    setEditTables(menu.defaultTableCount || 5);
  };

  const handleSaveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMenu) return;
    if (!editName.trim()) {
      showToast('Tên thực đơn không được để trống.', 'error');
      return;
    }
    try {
      setSavingEdit(true);
      await savedMenuService.updateSavedMenu(editingMenu.id, {
        name: editName.trim(),
        note: editNote.trim() || null,
        defaultTableCount: Math.max(1, editTables),
        defaultGuestCount: Math.max(1, editTables) * (editingMenu.defaultGuestsPerTable === 10 ? 10 : 6),
        defaultGuestsPerTable: editingMenu.defaultGuestsPerTable === 10 ? 10 : 6,
        source: editingMenu.source === 'AI_RECOMMENDATION' ? 'AI_RECOMMENDATION' : 'MANUAL',
        items: editingMenu.items.map((it) => ({
          dishId: it.dishId,
          quantityPerTable: it.quantityPerTable,
        })),
      });
      showToast('Đã cập nhật thông tin thực đơn.', 'success');
      setEditingMenu(null);
      await fetchMenus();
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể cập nhật thực đơn.'), 'error');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (menu: SavedMenuResponse) => {
    if (!window.confirm(`Bạn có chắc muốn xóa thực đơn "${menu.name}" khỏi danh sách đã lưu?`)) {
      return;
    }
    try {
      setDeletingId(menu.id);
      await savedMenuService.deleteSavedMenu(menu.id);
      showToast(`Đã xóa thực đơn "${menu.name}".`, 'info');
      setMenus((prev) => prev.filter((m) => m.id !== menu.id));
    } catch (err) {
      showToast(extractErrorMessage(err, 'Không thể xóa thực đơn.'), 'error');
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 space-y-8 animate-fade-up-1">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full border border-amber-200 bg-amber-50 px-3 py-0.5 text-xs font-semibold text-amber-900 mb-2">
            <BookmarkCheck className="h-3.5 w-3.5 text-amber-700" />
            <span>Bộ sưu tập cá nhân</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold text-stone-900 tracking-tight">
            Thực đơn đã lưu của tôi
          </h1>
          <p className="mt-1 text-sm text-stone-500">
            Lưu trữ các thực đơn tự chọn hoặc gợi ý từ AI để chỉnh sửa và đặt tiệc nhanh chóng bất cứ lúc nào.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => openChatbotWidget({ openAdvisorPanel: true })}
            className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-4 py-2.5 text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
          >
            <Sparkles className="h-4 w-4 text-amber-700" />
            <span>Gợi ý thực đơn AI</span>
          </button>
          <Link
            to="/menu-builder"
            className="inline-flex items-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2.5 text-xs font-semibold text-white shadow-xs transition-colors"
          >
            <Plus className="h-4 w-4" />
            <span>Tự chọn thực đơn mới</span>
          </Link>
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="py-24 flex flex-col items-center justify-center text-stone-500">
          <Loader2 className="h-8 w-8 animate-spin text-amber-700 mb-3" />
          <p className="text-sm font-medium">Đang tải thực đơn đã lưu...</p>
        </div>
      ) : menus.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center shadow-2xs space-y-4">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-50 text-amber-700 border border-amber-200">
            <Utensils className="h-7 w-7" />
          </div>
          <h2 className="text-lg font-bold text-stone-900">Bạn chưa lưu thực đơn nào</h2>
          <p className="text-sm text-stone-500 max-w-md mx-auto">
            Hãy tự chọn các món ăn yêu thích hoặc nhờ trợ lý AI gợi ý thực đơn theo ngân sách rồi lưu lại tại đây.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link
              to="/menu-builder"
              className="inline-flex items-center gap-2 rounded-xl bg-amber-700 hover:bg-amber-800 px-5 py-2.5 text-xs font-semibold text-white"
            >
              <Plus className="h-4 w-4" />
              <span>Tự chọn món ngay</span>
            </Link>
            <button
              type="button"
              onClick={() => openChatbotWidget({ openAdvisorPanel: true })}
              className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-5 py-2.5 text-xs font-semibold text-stone-800 cursor-pointer"
            >
              <Sparkles className="h-4 w-4 text-amber-700" />
              <span>Thử gợi ý AI</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {menus.map((menu) => (
            <div
              key={menu.id}
              className="rounded-2xl border border-stone-200 bg-white p-6 shadow-2xs flex flex-col justify-between space-y-5"
            >
              <div className="space-y-4">
                {/* Title & Source */}
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border ${
                          menu.source === 'AI_RECOMMENDATION'
                            ? 'bg-amber-50 text-amber-900 border-amber-200'
                            : 'bg-stone-100 text-stone-700 border-stone-200'
                        }`}
                      >
                        {menu.source === 'AI_RECOMMENDATION' ? (
                          <>
                            <Sparkles className="h-3 w-3 text-amber-700" />
                            <span>Gợi ý từ AI</span>
                          </>
                        ) : (
                          <>
                            <Utensils className="h-3 w-3 text-stone-600" />
                            <span>Tự chọn món</span>
                          </>
                        )}
                      </span>
                      {menu.defaultTableCount && (
                        <span className="text-[11px] font-medium text-stone-500">
                          • Dự kiến {menu.defaultTableCount} bàn ({menu.defaultGuestCount || menu.defaultTableCount * (menu.defaultGuestsPerTable === 10 ? 10 : 6)} khách)
                        </span>
                      )}
                    </div>
                    <h2 className="text-lg font-bold text-stone-900">{menu.name}</h2>
                    {menu.note && <p className="text-xs text-stone-500">{menu.note}</p>}
                  </div>

                  <button
                    type="button"
                    onClick={() => openEditModal(menu)}
                    className="p-2 rounded-xl border border-stone-200 text-stone-500 hover:text-amber-700 hover:bg-amber-50 transition-colors cursor-pointer"
                    title="Đổi tên / sửa ghi chú"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                </div>

                {/* Hidden Dish Warning */}
                {menu.hasHiddenDishes && (
                  <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
                    <div className="flex items-center gap-1.5 font-bold">
                      <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0" />
                      <span>Có món ăn hiện đang tạm ngừng phục vụ</span>
                    </div>
                    {menu.warnings.map((w, idx) => (
                      <p key={idx} className="text-[11px] text-amber-800 pl-5">
                        • {w}
                      </p>
                    ))}
                  </div>
                )}

                {/* Dish List */}
                <div className="divide-y divide-stone-100 rounded-xl border border-stone-100 bg-stone-50/50">
                  {menu.items.map((item) => (
                    <div key={item.id} className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs">
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold truncate ${
                              item.available ? 'text-stone-900' : 'text-stone-400 line-through'
                            }`}
                          >
                            {item.dishName}
                          </span>
                          {!item.available && (
                            <span className="inline-flex items-center rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-bold text-rose-700 shrink-0">
                              Ngừng phục vụ
                            </span>
                          )}
                        </div>
                        <span className="text-[11px] text-stone-500">
                          {item.quantityPerTable} phần/bàn × {formatVnd(item.currentUnitPrice)}
                        </span>
                      </div>
                      <div className="font-bold text-stone-800 tabular-nums shrink-0">
                        {item.available ? formatVnd(item.lineTotalPerTable) : '0 đ'}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Footer Totals & Actions */}
              <div className="border-t border-stone-100 pt-4 space-y-4">
                <div className="flex items-center justify-between text-xs">
                  <div>
                    <span className="text-stone-500">Đơn giá hiện hành (món khả dụng):</span>
                    <div className="text-base font-extrabold text-amber-800 tabular-nums">
                      {formatVnd(menu.activePricePerTable)} / bàn
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="text-stone-500">
                      Ước tính {menu.defaultTableCount || 1} bàn:
                    </span>
                    <div className="text-sm font-bold text-stone-900 tabular-nums">
                      {formatVnd(menu.estimatedTotalAmount)}
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleDelete(menu)}
                    disabled={deletingId === menu.id}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-stone-200 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa</span>
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => navigate(`/menu-builder?savedMenuId=${menu.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-stone-300 bg-white hover:bg-stone-50 px-3.5 py-2 text-xs font-semibold text-stone-800 transition-colors cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>Chỉnh sửa món</span>
                    </button>
                    <button
                      type="button"
                      disabled={menu.activeItemsCount === 0}
                      onClick={() => navigate(`/checkout?savedMenuId=${menu.id}`)}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 px-4 py-2 text-xs font-semibold text-white shadow-xs disabled:opacity-40 transition-colors cursor-pointer"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      <span>Đặt tiệc ngay</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Edit Metadata Modal */}
      {editingMenu &&
        createPortal(
          <div className="fixed inset-0 z-[100] flex items-center justify-center bg-stone-950/65 backdrop-blur-[2px] p-4">
          <div className="w-full max-w-md rounded-2xl border border-stone-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-stone-100 pb-3">
              <h3 className="text-base font-bold text-stone-900">Cập nhật thông tin thực đơn</h3>
              <button
                type="button"
                onClick={() => setEditingMenu(null)}
                className="p-1 rounded-lg text-stone-400 hover:text-stone-700 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Tên thực đơn *</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Số bàn dự kiến</label>
                <input
                  type="number"
                  min={1}
                  max={500}
                  value={editTables}
                  onChange={(e) => setEditTables(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm font-bold text-stone-900 focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-stone-700 mb-1">Ghi chú</label>
                <textarea
                  rows={2}
                  value={editNote}
                  onChange={(e) => setEditNote(e.target.value)}
                  className="w-full rounded-xl border border-stone-300 px-3.5 py-2 text-sm text-stone-900 focus:border-amber-600 focus:outline-none"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingMenu(null)}
                  className="rounded-xl px-4 py-2 text-xs font-semibold text-stone-600 hover:bg-stone-100 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={savingEdit}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-amber-700 hover:bg-amber-800 px-5 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  {savingEdit ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4" />}
                  <span>Lưu thay đổi</span>
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
};
