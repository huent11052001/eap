'use strict';
const ui = Object.fromEntries([...document.querySelectorAll('[id]')].map((el) => [el.id, el]));
const number = (n) => n.toLocaleString('vi-VN');
const money = (n) => number(n) + ' ₫';
let products = [],
    categories = [],
    productMode = true,
    page = 1,
    ready = false;
let editing, removing, pages;
const resource = () => (productMode ? 'products' : 'categories');
const label = () => (productMode ? 'sản phẩm' : 'danh mục');

async function api(path, method = 'GET', data) {
    try {
        return await $.ajax({
            url: '/api/' + path,
            method,
            contentType: data === undefined ? false : 'application/json',
            data: JSON.stringify(data),
            dataType: 'json',
        });
    } catch (xhr) {
        if (xhr.status === 404) throw Error('Dữ liệu đã thay đổi. Hãy tải lại.');
        if (!xhr.status) throw Error('Không kết nối được với máy chủ.');
        throw Error('Yêu cầu thất bại (' + xhr.status + '). Kiểm tra dữ liệu và kết nối máy chủ.');
    }
}

function options(select, first) {
    select.replaceChildren(new Option(first, ''), ...categories.map((c) => new Option(c.name, c.id)));
}

async function load(message = '') {
    ready = false;
    ui.refresh.disabled = ui.add.disabled = true;
    ui.notice.textContent = 'Đang tải…';
    render();
    try {
        [products, categories] = await Promise.all([api('products'), api('categories')]);
        const previous = ui.filter.value;
        options(ui.filter, 'Tất cả danh mục');
        if (categories.some((c) => c.id === previous)) ui.filter.value = previous;
        ui.total.textContent = number(products.length);
        ui.groups.textContent = number(categories.length);
        ui.stock.textContent = number(products.reduce((n, p) => n + p.quantity, 0));
        ui.value.textContent = money(products.reduce((n, p) => n + p.quantity * p.price, 0));
        ready = true;
        ui.notice.textContent = message;
    } catch {
        ui.notice.textContent =
            message + ' Không tải được dữ liệu. Kiểm tra máy chủ và MongoDB rồi bấm Tải lại.';
        for (const el of document.querySelectorAll('article b')) el.textContent = '—';
    } finally {
        ui.refresh.disabled = false;
        ui.add.disabled = !ready;
        render();
    }
}

function render() {
    ui.products.setAttribute('aria-pressed', productMode);
    ui.categories.setAttribute('aria-pressed', !productMode);
    ui.filter.hidden = !productMode;
    ui.add.textContent = '＋ Thêm ' + label();
    const titles = productMode
        ? ['Sản phẩm', 'Danh mục', 'Đơn giá', 'Tồn kho', 'Thao tác']
        : ['Danh mục', 'Mô tả', 'Số sản phẩm', 'Thao tác'];
    ui.head.replaceChildren();
    const header = ui.head.insertRow();
    titles.forEach((t) => (header.appendChild(document.createElement('th')).textContent = t));
    const query = ui.search.value.trim().toLowerCase();
    const items = ready
        ? (productMode ? products : categories).filter(
              (item) =>
                  (!productMode || !ui.filter.value || item.categoryId === ui.filter.value) &&
                  [item.name, item.description].some((s) => s?.toLowerCase().includes(query)),
          )
        : [];
    pages = Math.max(1, Math.ceil(items.length / 10));
    page = Math.min(page, pages);
    ui.prev.disabled = page === 1;
    ui.next.disabled = page === pages;
    ui.page.textContent = page + ' / ' + pages;
    ui.count.textContent = items.length + ' ' + label();
    ui.empty.hidden = !ready || items.length > 0;
    ui.empty.textContent =
        query || (productMode && ui.filter.value)
            ? 'Không có kết quả phù hợp.'
            : 'Chưa có ' + label() + '. Bấm “Thêm ' + label() + '” để bắt đầu.';
    ui.rows.replaceChildren();
    for (const item of items.slice((page - 1) * 10, page * 10)) {
        const row = ui.rows.insertRow();
        const name = row.insertCell();
        name.textContent = item.name;
        if (productMode) {
            if (item.description)
                name.appendChild(document.createElement('small')).textContent = item.description;
            row.insertCell().textContent =
                categories.find((c) => c.id === item.categoryId)?.name || 'Chưa phân loại';
            row.insertCell().textContent = money(item.price);
            const badge = row.insertCell().appendChild(document.createElement('span'));
            badge.className = item.quantity ? 'badge' : 'badge zero';
            badge.textContent = item.quantity ? number(item.quantity) : 'Hết hàng';
        } else {
            row.insertCell().textContent = item.description || '—';
            row.insertCell().textContent = products.filter((p) => p.categoryId === item.id).length;
        }
        const actions = row.insertCell();
        for (const action of ['Sửa', 'Xóa']) {
            const button = actions.appendChild(document.createElement('button'));
            button.textContent = action;
            button.onclick = () => openEditor(item, action === 'Xóa');
        }
    }
}

function openEditor(item, remove = false) {
    editing = item;
    removing = remove;
    const blocked = remove && !productMode && products.some((p) => p.categoryId === item.id);
    ui.title.textContent = (remove ? 'Xóa ' : item ? 'Sửa ' : 'Thêm ') + label();
    ui.fields.hidden = remove;
    ui.details.hidden = ui.details.disabled = !productMode;
    ui.form.noValidate = remove;
    ui.itemName.value = item?.name ?? '';
    ui.description.value = item?.description ?? '';
    ui.quantity.value = item?.quantity ?? 0;
    ui.price.value = item?.price ?? '';
    options(ui.category, 'Chưa phân loại');
    ui.category.value = item?.categoryId ?? '';
    ui.warning.textContent = blocked
        ? 'Hãy chuyển sản phẩm sang danh mục khác trước khi xóa.'
        : remove
        ? 'Xóa “' + item.name + '”? Thao tác này không thể hoàn tác.'
        : '';
    ui.save.hidden = blocked;
    ui.save.textContent = remove ? 'Xóa' : 'Lưu';
    ui.save.classList.toggle('danger', remove);
    ui.editor.showModal();
}

ui.form.onsubmit = async (event) => {
    event.preventDefault();
    if (ui.save.hidden || ui.save.disabled) return;
    const data = { name: ui.itemName.value.trim(), description: ui.description.value.trim() };
    if (productMode)
        Object.assign(data, {
            price: Number(ui.price.value),
            quantity: Number(ui.quantity.value),
            categoryId: ui.category.value || null,
        });
    ui.save.disabled = ui.cancel.disabled = true;
    try {
        await api(
            resource() + (editing ? '/' + editing.id : ''),
            removing ? 'DELETE' : editing ? 'PUT' : 'POST',
            removing ? undefined : data,
        );
        ui.editor.close();
        ui.search.value = ui.filter.value = '';
        page = 1;
        await load((removing ? 'Đã xóa ' : 'Đã lưu ') + label() + '.');
    } catch (error) {
        ui.warning.textContent = error.message;
    } finally {
        ui.save.disabled = ui.cancel.disabled = false;
    }
};
ui.editor.oncancel = (e) => {
    if (ui.save.disabled) e.preventDefault();
};
ui.cancel.onclick = () => ui.editor.close();
ui.add.onclick = () => openEditor();
ui.refresh.onclick = () => load();
ui.search.oninput = ui.filter.onchange = () => {
    page = 1;
    render();
};
ui.prev.onclick = () => {
    page--;
    render();
};
ui.next.onclick = () => {
    page++;
    render();
};
ui.products.onclick = ui.categories.onclick = (event) => {
    productMode = event.currentTarget === ui.products;
    ui.search.value = ui.filter.value = '';
    page = 1;
    render();
};
load();
