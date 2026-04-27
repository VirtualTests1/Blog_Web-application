document.addEventListener('DOMContentLoaded', function() {
    // 初始化表单的拖拽和调整大小
    initFormInteractions();
    
    // 初始化卡片的拖拽和调整大小
    initCardInteractions();
    
    // 初始化滚动效果
    initScrollEffects();
    
    // 初始化展开/折叠功能
    initToggleFeatures();
    
    // 初始化瀑布流布局
    initMasonryLayout();
    
    // 为新添加的卡片添加颜色
    assignCardColors();
});

// 初始化表单交互
function initFormInteractions() {
    const formContainer = document.getElementById('form-container');
    if (!formContainer) return;

    // 调整大小功能
    interact('.form-container.resizable')
        .resizable({
            edges: { left: true, right: true, bottom: true, top: false },
            listeners: {
                move(event) {
                    const target = event.target;
                    let x = (parseFloat(target.getAttribute('data-x')) || 0);
                    let y = (parseFloat(target.getAttribute('data-y')) || 0);

                    target.style.width = event.rect.width + 'px';
                    target.style.height = event.rect.height + 'px';

                    x += event.deltaRect.left;
                    y += event.deltaRect.top;

                    target.style.webkitTransform = target.style.transform =
                        'translate(' + x + 'px,' + y + 'px)';

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                }
            },
            modifiers: [
                interact.modifiers.restrictSize({
                    min: { width: 300, height: 200 }
                })
            ],
            inertia: true
        });

    // 拖拽功能 - 限制在首屏内
    interact('.form-container.draggable')
        .draggable({
            inertia: true,
            modifiers: [
                interact.modifiers.restrictRect({
                    restriction: 'viewport',
                    endOnly: false
                })
            ],
            autoScroll: true,
            listeners: {
                move(event) {
                    const target = event.target;
                    let x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx;
                    let y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy;

                    target.style.webkitTransform = target.style.transform =
                        'translate(' + x + 'px, ' + y + 'px)';

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                }
            }
        });
}

// 初始化卡片交互
function initCardInteractions() {
    // 调整大小功能 - 无限制
    interact('.post-card.resizable')
        .resizable({
            edges: { left: true, right: true, bottom: true, top: true },
            listeners: {
                move(event) {
                    const target = event.target;
                    let x = (parseFloat(target.getAttribute('data-x')) || 0);
                    let y = (parseFloat(target.getAttribute('data-y')) || 0);

                    target.style.width = event.rect.width + 'px';
                    target.style.height = event.rect.height + 'px';

                    x += event.deltaRect.left;
                    y += event.deltaRect.top;

                    target.style.webkitTransform = target.style.transform =
                        'translate(' + x + 'px,' + y + 'px)';

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                    
                    // 重新布局瀑布流
                    setTimeout(initMasonryLayout, 100);
                }
            },
            modifiers: [
                interact.modifiers.restrictSize({
                    min: { width: 200, height: 100 }
                })
            ],
            inertia: true
        });

    // 拖拽排序功能 - 无限制跨区，有吸附效果
    const postsContainer = document.getElementById('posts-container');
    if (!postsContainer) return;

    interact('.post-card.draggable')
        .draggable({
            inertia: true,
            modifiers: [
                interact.modifiers.snap({
                    targets: [
                        interact.snappers.grid({ x: 10, y: 10 })
                    ],
                    range: Infinity,
                    relativePoints: [ { x: 0, y: 0 } ]
                }),
                interact.modifiers.restrictRect({
                    restriction: document.body,
                    endOnly: false
                })
            ],
            autoScroll: true,
            listeners: {
                start(event) {
                    event.target.classList.add('dragging');
                },
                move(event) {
                    const target = event.target;
                    let x = (parseFloat(target.getAttribute('data-x')) || 0) + event.dx;
                    let y = (parseFloat(target.getAttribute('data-y')) || 0) + event.dy;

                    target.style.webkitTransform = target.style.transform =
                        'translate(' + x + 'px, ' + y + 'px)';

                    target.setAttribute('data-x', x);
                    target.setAttribute('data-y', y);
                    
                    // 检测碰撞并交换位置
                    checkAndSwapCards(event);
                },
                end(event) {
                    event.target.classList.remove('dragging');
                    // 重新布局瀑布流
                    setTimeout(initMasonryLayout, 100);
                }
            }
        });
}

// 检查并交换卡片位置
function checkAndSwapCards(event) {
    const draggingCard = event.target;
    const allCards = document.querySelectorAll('.post-card:not(.dragging)');
    
    const draggingRect = draggingCard.getBoundingClientRect();
    const draggingCenterX = draggingRect.left + draggingRect.width / 2;
    const draggingCenterY = draggingRect.top + draggingRect.height / 2;
    
    for (const card of allCards) {
        const cardRect = card.getBoundingClientRect();
        
        if (draggingCenterX >= cardRect.left && 
            draggingCenterX <= cardRect.right &&
            draggingCenterY >= cardRect.top && 
            draggingCenterY <= cardRect.bottom) {
            
            // 交换DOM位置
            const parent1 = draggingCard.parentElement;
            const parent2 = card.parentElement;
            
            if (parent1 !== parent2) {
                const nextSibling1 = draggingCard.nextSibling;
                const nextSibling2 = card.nextSibling;
                
                parent1.insertBefore(card, nextSibling1);
                parent2.insertBefore(draggingCard, nextSibling2);
            }
            
            break;
        }
    }
}

// 初始化滚动效果
function initScrollEffects() {
    const formContainer = document.getElementById('form-container');
    const floatingForm = document.getElementById('floating-form');
    
    if (!formContainer || !floatingForm) return;
    
    // 克隆表单到悬浮栏
    const formClone = formContainer.cloneNode(true);
    formClone.id = 'floating-form-content';
    formClone.classList.add('floating-form-content');
    floatingForm.appendChild(formClone);
    
    // 隐藏克隆的表单中的个人信息部分（默认）
    const floatingPersonalInfo = formClone.querySelector('#personal-info-section');
    if (floatingPersonalInfo) {
        floatingPersonalInfo.classList.add('collapsed');
    }
    
    // 为悬浮表单添加展开按钮功能
    const expandBtn = document.getElementById('expand-form');
    if (expandBtn) {
        expandBtn.addEventListener('click', function() {
            floatingForm.classList.toggle('expanded');
            this.textContent = floatingForm.classList.contains('expanded') ? '收起' : '展开';
        });
    }
    
    // 滚动监听
    let lastScrollTop = 0;
    let isFormVisible = true;
    
    window.addEventListener('scroll', function() {
        const scrollTop = window.pageYOffset || document.documentElement.scrollTop;
        const formTop = formContainer.offsetTop;
        const formHeight = formContainer.offsetHeight;
        
        // 判断是否滚动出首屏
        if (scrollTop > formTop + formHeight && isFormVisible) {
            // 滚动出首屏，显示悬浮栏
            formContainer.style.opacity = '0';
            floatingForm.classList.remove('hidden');
            floatingForm.classList.add('slide-down');
            isFormVisible = false;
        } else if (scrollTop <= formTop && !isFormVisible) {
            // 滚回首屏，隐藏悬浮栏
            formContainer.style.opacity = '1';
            floatingForm.classList.add('hidden');
            floatingForm.classList.remove('slide-down');
            isFormVisible = true;
        }
        
        lastScrollTop = scrollTop;
    });
}

// 初始化展开/折叠功能
function initToggleFeatures() {
    const toggleBtn = document.getElementById('toggle-personal-info');
    const personalInfoSection = document.getElementById('personal-info-section');
    
    if (toggleBtn && personalInfoSection) {
        toggleBtn.addEventListener('click', function() {
            personalInfoSection.classList.toggle('collapsed');
            const toggleIcon = this.querySelector('.toggle-icon');
            if (toggleIcon) {
                toggleIcon.textContent = personalInfoSection.classList.contains('collapsed') ? '▼' : '▲';
            }
        });
    }
}

// 初始化瀑布流布局
function initMasonryLayout() {
    const container = document.getElementById('posts-container');
    if (!container) return;
    
    const items = container.querySelectorAll('.masonry-item');
    if (items.length === 0) return;
    
    // 计算列数
    const containerWidth = container.offsetWidth;
    const itemWidth = items[0].offsetWidth + 20; // 加上间距
    const columns = Math.max(1, Math.floor(containerWidth / itemWidth));
    
    // 初始化列高度
    const columnHeights = new Array(columns).fill(0);
    
    // 定位每个项目
    items.forEach(item => {
        // 找到最短的列
        let minHeight = Math.min(...columnHeights);
        let minColumn = columnHeights.indexOf(minHeight);
        
        // 设置位置
        const left = minColumn * itemWidth;
        item.style.position = 'absolute';
        item.style.left = `${left}px`;
        item.style.top = `${minHeight}px`;
        
        // 更新列高度
        columnHeights[minColumn] += item.offsetHeight + 20; // 加上间距
    });
    
    // 设置容器高度
    container.style.height = `${Math.max(...columnHeights)}px`;
}

// 为卡片分配颜色
function assignCardColors() {
    const cards = document.querySelectorAll('.post-card');
    const colors = [
        { bg: '#FFE5E5', border: '#FFB3B3' },
        { bg: '#E5F3FF', border: '#B3D9FF' },
        { bg: '#E5FFE5', border: '#B3FFB3' },
        { bg: '#FFF5E5', border: '#FFE0B3' },
        { bg: '#F5E5FF', border: '#D9B3FF' },
        { bg: '#E5FFF5', border: '#B3FFD9' },
        { bg: '#FFE5F5', border: '#FFB3E0' },
        { bg: '#E5E5FF', border: '#B3B3FF' }
    ];
    
    cards.forEach((card, index) => {
        const colorIndex = index % colors.length;
        const color = colors[colorIndex];
        
        card.style.backgroundColor = color.bg;
        card.style.borderColor = color.border;
        
        // 为头像设置对比色
        const avatar = card.querySelector('.user-avatar');
        if (avatar) {
            avatar.style.backgroundColor = color.border;
        }
    });
}

// 窗口大小改变时重新布局
window.addEventListener('resize', function() {
    initMasonryLayout();
});

// 页面加载完成后延迟执行瀑布流布局（确保样式已应用）
window.addEventListener('load', function() {
    setTimeout(initMasonryLayout, 100);
});